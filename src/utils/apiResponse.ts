import { Response } from 'express';
import { ApiResponse } from '../types';

export function sendSuccess<T>(res: Response, data: T, message = 'Success', status = 200) {
  const body: ApiResponse<T> = {
    success: true,
    data,
    message,
    error: null,
  };
  return res.status(status).json(body);
}

export function sendError(res: Response, message: string, status = 400, error?: string) {
  const body: ApiResponse = {
    success: false,
    data: null,
    message,
    error: error || message,
  };
  return res.status(status).json(body);
}
