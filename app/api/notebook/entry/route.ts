import { NextRequest } from 'next/server';
import { GET as baseGET, POST as basePOST } from '../route';

export async function GET(req: NextRequest) {
  return baseGET(req);
}

export async function POST(req: NextRequest) {
  return basePOST(req);
}
