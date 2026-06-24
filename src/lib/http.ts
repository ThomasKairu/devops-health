import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from '@/lib/errors';

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function created<T>(data: T) {
  return ok(data, { status: 201 });
}

export function fail(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: { code: 'validation_error', message: 'Request validation failed', details: error.flatten() } },
      { status: 422 }
    );
  }
  console.error(error);
  return NextResponse.json(
    { error: { code: 'internal_error', message: 'Unexpected server error', details: {} } },
    { status: 500 }
  );
}
