import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getClasses(_req: Request, res: Response) {
  try {
    const classes = await prisma.class.findMany({ orderBy: { order: 'asc' } });
    sendSuccess(res, classes);
  } catch (error) {
    console.error('Get classes error:', error);
    sendError(res, 'Failed to fetch classes', 500);
  }
}

export async function getTransportZones(_req: Request, res: Response) {
  try {
    const zones = await prisma.transportZone.findMany({ orderBy: { name: 'asc' } });
    sendSuccess(res, zones);
  } catch (error) {
    console.error('Get transport zones error:', error);
    sendError(res, 'Failed to fetch transport zones', 500);
  }
}

export async function getAcademicYears(_req: Request, res: Response) {
  try {
    const years = await prisma.academicYear.findMany({ orderBy: { startDate: 'desc' } });
    sendSuccess(res, years);
  } catch (error) {
    console.error('Get academic years error:', error);
    sendError(res, 'Failed to fetch academic years', 500);
  }
}

export async function getFeeHeads(_req: Request, res: Response) {
  try {
    const heads = await prisma.feeHead.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    sendSuccess(res, heads);
  } catch (error) {
    console.error('Get fee heads error:', error);
    sendError(res, 'Failed to fetch fee heads', 500);
  }
}
