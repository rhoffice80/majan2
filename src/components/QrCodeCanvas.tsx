import QRCode from 'qrcode';
import {useEffect, useRef} from 'react';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  className?: string;
}

export function QrCodeCanvas({
  value,
  size = 180,
  darkColor = '#141413',
  lightColor = '#ffffff',
  className = '',
}: QrCodeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) return;
    const scale = Math.max(2, Math.round((window.devicePixelRatio || 2) * 1.5));
    QRCode.toCanvas(
      canvas,
      value,
      {
        width: size * scale,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: darkColor,
          light: lightColor,
        },
      },
      () => {
        // Rendered cleanly onto canvas
      }
    );
  }, [value, size, darkColor, lightColor]);

  return (
    <canvas
      ref={canvasRef}
      style={{width: size, height: size}}
      aria-label={`QR code for ${value}`}
      className={`block rounded-md ${className}`}
    />
  );
}

export async function downloadQrSvg(value: string, filename: string, darkColor = '#141413'): Promise<void> {
  const svg = await QRCode.toString(value, {
    type: 'svg',
    margin: 2,
    width: 600,
    errorCorrectionLevel: 'M',
    color: {dark: darkColor, light: '#ffffff'},
  });
  const blob = new Blob([svg], {type: 'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadQrPng(value: string, filename: string, darkColor = '#141413'): Promise<void> {
  const dataUrl = await QRCode.toDataURL(value, {
    width: 1024,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {dark: darkColor, light: '#ffffff'},
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}
