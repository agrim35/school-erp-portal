import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

export async function listAnnouncements(req: Request, res: Response) {
  try {
    const limitStr = qstr(req.query.limit);
    const limit = parseInt(limitStr, 10) || 20;

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    sendSuccess(res, announcements);
  } catch (error) {
    console.error('List announcements error:', error);
    sendError(res, 'Failed to fetch announcements', 500);
  }
}

export async function createAnnouncement(req: Request, res: Response) {
  try {
    const { title, body } = req.body;

    if (!title?.trim() || !body?.trim()) {
      sendError(res, 'Title and body are required', 400);
      return;
    }

    const announcement = await prisma.announcement.create({
      data: { title: title.trim(), body: body.trim() },
    });

    sendSuccess(res, announcement, 'Announcement created', 201);
  } catch (error) {
    console.error('Create announcement error:', error);
    sendError(res, 'Failed to create announcement', 500);
  }
}

export async function deleteAnnouncement(req: Request, res: Response) {
  try {
    const id = qstr(req.params.id);

    await prisma.announcement.delete({ where: { id } });

    sendSuccess(res, null, 'Announcement deleted');
  } catch (error) {
    console.error('Delete announcement error:', error);
    sendError(res, 'Failed to delete announcement', 500);
  }
}
