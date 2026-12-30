import React from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const LOGO_SULTRA = require('../../assets/logo-sultra.png');

interface IconProps {
  color?: string;
  size?: number;
}

/**
 * Logo Resmi Pemerintah Provinsi Sulawesi Tenggara dalam bingkai bulat/squircle bersih
 */
export function SamsatLogoMark({ size = 38 }: { size?: number }) {
  const imgSize = Math.round(size * 0.8);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      <Image
        source={LOGO_SULTRA}
        style={{ width: imgSize, height: imgSize }}
        resizeMode="contain"
      />
    </View>
  );
}

/**
 * Bayar Pajak Kendaraan — Modern Duotone Car + Verification Check Badge
 */
export function CarTaxIcon({ color = '#00AA13', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="carGrad" x1="4" y1="7" x2="26" y2="25" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#00C817" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Bayangan halus */}
      <Rect x={5} y={24.5} width={20} height={2.5} rx={1.25} fill={color} fillOpacity={0.18} />
      {/* Kabin atas */}
      <Path
        d="M7.5 14L9.6 8.8C10.1 7.6 11.2 6.8 12.5 6.8H18.5C19.8 6.8 20.9 7.6 21.4 8.8L23.5 14H7.5Z"
        fill={color}
        fillOpacity={0.22}
      />
      {/* Bodi mobil utama */}
      <Rect x={4.5} y={13.2} width={22} height={8.8} rx={3.6} fill="url(#carGrad)" />
      {/* Kaca depan */}
      <Path
        d="M9.6 13.2L11 9.5C11.3 8.9 11.9 8.5 12.6 8.5H18.4C19.1 8.5 19.7 8.9 20 9.5L21.4 13.2H9.6Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Lampu depan */}
      <Rect x={7.5} y={16.4} width={3.6} height={2.2} rx={1.1} fill="#FFFFFF" />
      <Rect x={19.9} y={16.4} width={3.6} height={2.2} rx={1.1} fill="#FFFFFF" />
      {/* Roda */}
      <Rect x={7} y={21.5} width={3.6} height={2.8} rx={1.4} fill="#006B0B" />
      <Rect x={20.4} y={21.5} width={3.6} height={2.8} rx={1.4} fill="#006B0B" />
      {/* Lencana centang pajak */}
      <Circle cx={25} cy={9.5} r={5.2} fill="#FFFFFF" />
      <Circle cx={25} cy={9.5} r={4.2} fill="#00C817" />
      <Path
        d="M23.1 9.5L24.4 10.8L27 8.1"
        stroke="#FFFFFF"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * e-KTP + Sidik Jari — Modern Smartcard Duotone + Golden Chip + NFC Wave
 */
export function IdCardIcon({ color = '#0099CC', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="ktpGrad" x1="3" y1="6" x2="29" y2="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#26C6F0" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Lapisan kartu belakang */}
      <Rect x={5} y={6.5} width={23} height={16} rx={4} fill={color} fillOpacity={0.18} />
      {/* Kartu utama */}
      <Rect x={3} y={9} width={24} height={17} rx={4} fill="url(#ktpGrad)" />
      {/* Chip emas SAM/e-KTP */}
      <Rect x={6.5} y={13} width={6} height={4.6} rx={1.2} fill="#FDE047" />
      <Path d="M8.5 13V17.6M10.5 13V17.6" stroke="#CA8A04" strokeWidth={0.9} />
      {/* Baris data */}
      <Rect x={15} y={13.4} width={8.5} height={2} rx={1} fill="#FFFFFF" fillOpacity={0.95} />
      <Rect x={15} y={17} width={6.2} height={1.8} rx={0.9} fill="#FFFFFF" fillOpacity={0.72} />
      <Rect x={6.5} y={20.5} width={11} height={1.8} rx={0.9} fill="#FFFFFF" fillOpacity={0.55} />
      {/* Gelombang NFC */}
      <Circle cx={25.5} cy={10} r={4.5} fill="#FFFFFF" />
      <Path
        d="M23.8 11.4C24.8 10.6 24.8 9.2 23.8 8.4M25.6 12.6C27.2 11.2 27.2 8.6 25.6 7.2"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/**
 * Scan Wajah 1:N — Modern Biometric Face ID Duotone + Glowing Scan Line
 */
export function FaceScanIcon({ color = '#8B2FC9', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="frGrad" x1="6" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#C06CF5" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Latar lembut dalam bingkai */}
      <Rect x={6.5} y={6.5} width={19} height={19} rx={6} fill={color} fillOpacity={0.14} />
      {/* 4 sudut viewfinder bulat */}
      <Path
        d="M5 10.5V8C5 6.3 6.3 5 8 5H10.5M21.5 5H24C25.7 5 27 6.3 27 8V10.5M27 21.5V24C27 25.7 25.7 27 24 27H21.5M10.5 27H8C6.3 27 5 25.7 5 24V21.5"
        stroke="url(#frGrad)"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {/* Kontur kepala & senyum biometrik */}
      <Circle cx={16} cy={13.5} r={3.6} fill="url(#frGrad)" />
      <Path
        d="M10.6 22.2C11.4 19.6 13.4 18.2 16 18.2C18.6 18.2 20.6 19.6 21.4 22.2"
        stroke={color}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
      {/* Garis laser pemindai modern */}
      <Rect x={7} y={15.2} width={18} height={1.8} rx={0.9} fill="#F472B6" fillOpacity={0.85} />
    </Svg>
  );
}

/**
 * Syarat Berkas — Modern Layered Duotone Document + Checklist Accent
 */
export function DocumentIcon({ color = '#F06400', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="docGrad" x1="6" y1="4" x2="25" y2="28" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FF8A2B" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Lembar belakang */}
      <Rect x={10} y={4.5} width={15} height={19.5} rx={3.5} fill={color} fillOpacity={0.2} />
      {/* Lembar utama */}
      <Rect x={6.5} y={7.5} width={17} height={20.5} rx={3.8} fill="url(#docGrad)" />
      {/* Baris checklist */}
      <Circle cx={10.8} cy={13.5} r={1.3} fill="#FFFFFF" />
      <Rect x={13.5} y={12.5} width={6.8} height={2} rx={1} fill="#FFFFFF" />
      <Circle cx={10.8} cy={18} r={1.3} fill="#FFFFFF" fillOpacity={0.85} />
      <Rect x={13.5} y={17} width={5.4} height={2} rx={1} fill="#FFFFFF" fillOpacity={0.85} />
      <Circle cx={10.8} cy={22.5} r={1.3} fill="#FFFFFF" fillOpacity={0.68} />
      <Rect x={13.5} y={21.5} width={6.2} height={2} rx={1} fill="#FFFFFF" fillOpacity={0.68} />
    </Svg>
  );
}

/**
 * Lokasi Samsat & Keliling — Modern Dimensional Map Pin + Radar Ring
 */
export function MapPinIcon({ color = '#009E52', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="pinGrad" x1="8" y1="4" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#10D16E" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Ring radar lantai */}
      <Rect x={8} y={24.2} width={16} height={3.6} rx={1.8} fill={color} fillOpacity={0.22} />
      {/* Pin utama */}
      <Path
        d="M16 4.5C10.8 4.5 6.8 8.5 6.8 13.7C6.8 19.6 13.6 25.1 15.4 26.4C15.8 26.7 16.2 26.7 16.6 26.4C18.4 25.1 25.2 19.6 25.2 13.7C25.2 8.5 21.2 4.5 16 4.5Z"
        fill="url(#pinGrad)"
      />
      {/* Titik putih tengah */}
      <Circle cx={16} cy={13.5} r={3.8} fill="#FFFFFF" />
      <Circle cx={16} cy={13.5} r={1.6} fill={color} />
    </Svg>
  );
}

/**
 * Pengaduan & Survei IKM — Modern Speech Bubble + Radiant Star
 */
export function StarChatIcon({ color = '#E11D48', size = 30 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id="chatGrad" x1="4" y1="5" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FB5274" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Gelembung chat modern */}
      <Path
        d="M7.5 6H24.5C26.4 6 28 7.6 28 9.5V19.5C28 21.4 26.4 23 24.5 23H14.2L9.2 26.8C8.5 27.3 7.5 26.8 7.5 25.9V23C5.6 23 4 21.4 4 19.5V9.5C4 7.6 5.6 6 7.5 6Z"
        fill="url(#chatGrad)"
      />
      {/* Bintang emas di tengah */}
      <Path
        d="M16 9.6L17.6 12.9L21.2 13.4L18.6 15.9L19.2 19.5L16 17.8L12.8 19.5L13.4 15.9L10.8 13.4L14.4 12.9L16 9.6Z"
        fill="#FEF08A"
      />
    </Svg>
  );
}

/**
 * QRIS Bank Sultra — Modern Rounded Duotone Finder Pattern
 */
export function QrisIcon({ color = '#0099CC', size = 26 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Defs>
        <LinearGradient id="qrisGrad" x1="3" y1="3" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#26C6F0" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      <Rect x={3} y={3} width={9} height={9} rx={2.5} fill={color} fillOpacity={0.18} stroke="url(#qrisGrad)" strokeWidth={2} />
      <Rect x={6} y={6} width={3} height={3} rx={1} fill={color} />
      <Rect x={16} y={3} width={9} height={9} rx={2.5} fill={color} fillOpacity={0.18} stroke="url(#qrisGrad)" strokeWidth={2} />
      <Rect x={19} y={6} width={3} height={3} rx={1} fill={color} />
      <Rect x={3} y={16} width={9} height={9} rx={2.5} fill={color} fillOpacity={0.18} stroke="url(#qrisGrad)" strokeWidth={2} />
      <Rect x={6} y={19} width={3} height={3} rx={1} fill={color} />
      <Rect x={16} y={16} width={4} height={4} rx={1.2} fill="url(#qrisGrad)" />
      <Rect x={21.5} y={16} width={3.5} height={3.5} rx={1} fill={color} fillOpacity={0.5} />
      <Rect x={16} y={21.5} width={3.5} height={3.5} rx={1} fill={color} fillOpacity={0.5} />
      <Rect x={21} y={21} width={4} height={4} rx={1.2} fill="url(#qrisGrad)" />
    </Svg>
  );
}

/**
 * Virtual Account Bank Sultra — Modern Duotone Bank Architecture
 */
export function BankIcon({ color = '#00AA13', size = 26 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Defs>
        <LinearGradient id="bankGrad" x1="3" y1="4" x2="25" y2="24" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#00C817" />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Atap pediment */}
      <Path d="M14 4L24.5 9.8C25 10.1 24.8 11 24.1 11H3.9C3.2 11 3 10.1 3.5 9.8L14 4Z" fill="url(#bankGrad)" />
      <Circle cx={14} cy={8.2} r={1.2} fill="#FFFFFF" />
      {/* Pilar */}
      <Rect x={6} y={13} width={2.8} height={7.5} rx={1.2} fill={color} fillOpacity={0.75} />
      <Rect x={12.6} y={13} width={2.8} height={7.5} rx={1.2} fill={color} fillOpacity={0.75} />
      <Rect x={19.2} y={13} width={2.8} height={7.5} rx={1.2} fill={color} fillOpacity={0.75} />
      {/* Dasar */}
      <Rect x={3.5} y={21.5} width={21} height={3} rx={1.5} fill="url(#bankGrad)" />
    </Svg>
  );
}
