import React from 'react';
import {
  Banknote,
  Briefcase,
  Car,
  CreditCard,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Layers,
  PawPrint,
  PiggyBank,
  Plane,
  Repeat,
  ShoppingBag,
  CircleDollarSign,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';

export interface IconOption {
  key: string;
  label: string;
}

export const CATEGORY_ICON_OPTIONS: IconOption[] = [
  { key: 'restaurant', label: 'Comida' },
  { key: 'car', label: 'Transporte' },
  { key: 'home', label: 'Hogar' },
  { key: 'bolt', label: 'Servicios' },
  { key: 'medical', label: 'Salud' },
  { key: 'shopping', label: 'Compras' },
  { key: 'movie', label: 'Ocio' },
  { key: 'subscriptions', label: 'Suscripciones' },
  { key: 'flight', label: 'Viajes' },
  { key: 'school', label: 'Educación' },
  { key: 'pets', label: 'Mascotas' },
  { key: 'gaming', label: 'Juegos' },
  { key: 'work', label: 'Trabajo' },
  { key: 'savings', label: 'Ahorro' },
  { key: 'gift', label: 'Regalos' },
  { key: 'wallet', label: 'Efectivo' },
  { key: 'bank', label: 'Banco' },
  { key: 'card', label: 'Tarjeta' },
  { key: 'cash', label: 'Billetes' },
  { key: 'money', label: 'Ingresos' },
  { key: 'category', label: 'Otros' },
];

export const ACCOUNT_ICON_OPTIONS: IconOption[] = [
  { key: 'wallet', label: 'Efectivo' },
  { key: 'bank', label: 'Banco' },
  { key: 'card', label: 'Tarjeta' },
  { key: 'savings', label: 'Ahorros' },
  { key: 'cash', label: 'Billetes' },
  { key: 'money', label: 'Otro' },
];

export const CategoryIcon: React.FC<{
  iconKey: string;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ iconKey, size = 20, className, style }) => {
  const props = { size, className, style };
  switch (iconKey) {
    case 'restaurant':
      return <Utensils {...props} />;
    case 'car':
      return <Car {...props} />;
    case 'home':
      return <Home {...props} />;
    case 'bolt':
      return <Zap {...props} />;
    case 'medical':
      return <HeartPulse {...props} />;
    case 'shopping':
      return <ShoppingBag {...props} />;
    case 'movie':
      return <Film {...props} />;
    case 'subscriptions':
      return <Repeat {...props} />;
    case 'flight':
      return <Plane {...props} />;
    case 'school':
      return <GraduationCap {...props} />;
    case 'pets':
      return <PawPrint {...props} />;
    case 'gaming':
      return <Gamepad2 {...props} />;
    case 'work':
      return <Briefcase {...props} />;
    case 'savings':
      return <PiggyBank {...props} />;
    case 'gift':
      return <Gift {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'bank':
      return <Landmark {...props} />;
    case 'card':
      return <CreditCard {...props} />;
    case 'cash':
      return <Banknote {...props} />;
    case 'money':
      return <CircleDollarSign {...props} />;
    case 'category':
    default:
      return <Layers {...props} />;
  }
};
