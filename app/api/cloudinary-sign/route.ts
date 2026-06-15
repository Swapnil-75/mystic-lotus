import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const folder = body.folder || 'healers-assets';
    const format = body.format || 'webp';
    const transformation = body.transformation || 'q_auto,f_auto';
    
    const timestamp = Math.round(new Date().getTime() / 1000);

    // Cloudinary signature parameters must be sorted alphabetically
    const paramsToSign: Record<string, string | number> = {
      folder,
      timestamp,
      format,
      transformation,
    };

    // Sort keys alphabetically
    const sortedKeys = Object.keys(paramsToSign).sort();
    const parameterString = sortedKeys
      .map(key => `${key}=${paramsToSign[key]}`)
      .join('&');

    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    
    // Check if the secret is configured
    if (!apiSecret || apiSecret === 'your_api_secret') {
      console.warn('Cloudinary API Secret is missing or using placeholder');
      return NextResponse.json(
        { error: 'Cloudinary credentials are not configured. Please add them to your .env file.' },
        { status: 500 }
      );
    }

    // Generate SHA-1 hex hash of the parameter string appended with API Secret
    const signature = crypto
      .createHash('sha1')
      .update(parameterString + apiSecret)
      .digest('hex');

    return NextResponse.json({
      signature,
      timestamp,
      folder,
      format,
      transformation,
      cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
    });
  } catch (err: any) {
    console.error('Error generating Cloudinary signature:', err);
    return NextResponse.json(
      { error: err.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
