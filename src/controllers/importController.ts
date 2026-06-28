import { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

interface ImportRow {
  name?: string
  fatherName?: string
  motherName?: string
  dob?: string | number
  gender?: string
  phone?: string | number
  address?: string
  class?: string
  transportZone?: string
  admissionNo?: string
}

export async function importStudents(req: Request, res: Response) {
  try {
    if (!req.file) {
      sendError(res, 'No file uploaded');
      return;
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<ImportRow>(sheet);

    if (rows.length === 0) {
      sendError(res, 'The uploaded file has no data rows');
      return;
    }

    const classes = await prisma.class.findMany();
    const zones = await prisma.transportZone.findMany();
    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });

    if (!activeYear) {
      sendError(res, 'No active academic year found. Please create one first.');
      return;
    }

    const classMap = new Map(classes.map((c) => [c.name.toLowerCase(), c.id]));
    const zoneMap = new Map(zones.map((z) => [z.name.toLowerCase(), z.id]));

    const errors: string[] = [];
    const toCreate: Array<{
      admissionNo: string
      name: string
      fatherName: string
      motherName: string | null
      dob: Date
      gender: 'MALE' | 'FEMALE' | 'OTHER'
      phone: string
      address: string
      classId: string
      academicYearId: string
      transportZoneId: string | null
    }> = [];

    const existingCount = await prisma.student.count();
    let admCounter = existingCount;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // Excel row (header is row 1)
      const rowErrors: string[] = [];

      const name = row.name?.toString().trim();
      const fatherName = row.fatherName?.toString().trim();
      const motherName = row.motherName?.toString().trim() || null;
      const phone = row.phone?.toString().trim();
      const address = row.address?.toString().trim();
      const className = row.class?.toString().trim();
      const zoneName = row.transportZone?.toString().trim();

      if (!name) rowErrors.push('name is missing');
      if (!fatherName) rowErrors.push("fatherName is missing");
      if (!phone) rowErrors.push('phone is missing');
      if (!address) rowErrors.push('address is missing');
      if (!className) rowErrors.push('class is missing');

      let classId = '';
      if (className) {
        classId = classMap.get(className.toLowerCase()) || '';
        if (!classId) rowErrors.push(`class "${className}" not found`);
      }

      let transportZoneId: string | null = null;
      if (zoneName) {
        transportZoneId = zoneMap.get(zoneName.toLowerCase()) || null;
        if (!transportZoneId) rowErrors.push(`transport zone "${zoneName}" not found`);
      }

      let dob: Date;
      if (row.dob) {
        if (typeof row.dob === 'number') {
          dob = excelDateToJS(row.dob);
        } else {
          dob = new Date(row.dob);
        }
        if (isNaN(dob.getTime())) {
          rowErrors.push('invalid date of birth');
          dob = new Date();
        }
      } else {
        rowErrors.push('dob is missing');
        dob = new Date();
      }

      const genderRaw = row.gender?.toString().trim().toUpperCase() || '';
      let gender: 'MALE' | 'FEMALE' | 'OTHER' = 'MALE';
      if (genderRaw === 'MALE' || genderRaw === 'M') gender = 'MALE';
      else if (genderRaw === 'FEMALE' || genderRaw === 'F') gender = 'FEMALE';
      else if (genderRaw === 'OTHER' || genderRaw === 'O') gender = 'OTHER';
      else if (genderRaw) rowErrors.push(`invalid gender "${row.gender}"`);
      else rowErrors.push('gender is missing');

      if (rowErrors.length > 0) {
        errors.push(`Row ${rowNum}: ${rowErrors.join(', ')}`);
        continue;
      }

      admCounter++;
      const admissionNo = row.admissionNo?.toString().trim() ||
        `ADM-${new Date().getFullYear()}-${String(admCounter).padStart(4, '0')}`;

      toCreate.push({
        admissionNo,
        name: name!,
        fatherName: fatherName!,
        motherName,
        dob,
        gender,
        phone: phone!,
        address: address!,
        classId,
        academicYearId: activeYear.id,
        transportZoneId,
      });
    }

    if (toCreate.length === 0) {
      sendError(res, 'No valid rows to import', 400, errors.join('\n'));
      return;
    }

    const result = await prisma.student.createMany({
      data: toCreate,
      skipDuplicates: true,
    });

    sendSuccess(res, {
      imported: result.count,
      totalRows: rows.length,
      skippedWithErrors: errors.length,
      errors: errors.length > 0 ? errors : null,
    }, `Imported ${result.count} students`);
  } catch (error) {
    console.error('Import error:', error);
    sendError(res, 'Failed to import students', 500);
  }
}

function excelDateToJS(serial: number): Date {
  const utcDays = Math.floor(serial - 25569);
  return new Date(utcDays * 86400 * 1000);
}
