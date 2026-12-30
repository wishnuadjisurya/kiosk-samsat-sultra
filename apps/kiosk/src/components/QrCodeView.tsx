import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import QRCode from 'qrcode';
import Svg, { Rect } from 'react-native-svg';

interface QrCodeViewProps {
  value: string;
  size?: number;
}

/**
 * Merender kode QR standar EMVCo / URL secara presisi menggunakan `qrcode` + `react-native-svg`
 * Berjalan konsisten di Android KIOSK maupun Web preview.
 */
export function QrCodeView({ value, size = 210 }: QrCodeViewProps) {
  const matrix = useMemo(() => {
    const qr = QRCode.create(value || 'SAMSAT-SULTRA', { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const cells: Array<{ x: number; y: number }> = [];
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          cells.push({ x: col, y: row });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const quietZone = 2;
  const viewBoxSize = matrix.count + quietZone * 2;

  return (
    <View style={[styles.wrap, { width: size + 16, height: size + 16 }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}>
        <Rect x={0} y={0} width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
        {matrix.cells.map((c, idx) => (
          <Rect
            key={idx}
            x={c.x + quietZone}
            y={c.y + quietZone}
            width={1.03}
            height={1.03}
            fill="#0F172A"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
});
