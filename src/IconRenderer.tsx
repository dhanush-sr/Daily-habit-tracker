/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Dumbbell, BookOpen, Footprints, Code, Brain,
  Flame, Heart, Music, Palette, Pencil,
  GraduationCap, Bike, Coffee, Salad, Pill,
  Sun, Moon, Zap, Target, Clock, HelpCircle
} from 'lucide-react';
import type { IconName } from './types';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Dumbbell, BookOpen, Footprints, Code, Brain,
  Flame, Heart, Music, Palette, Pencil,
  GraduationCap, Bike, Coffee, Salad, Pill,
  Sun, Moon, Zap, Target, Clock,
};

interface IconRendererProps {
  name: string;
  size?: number;
  className?: string;
}

export function IconRenderer({ name, size = 20, className }: IconRendererProps) {
  const Icon = ICON_MAP[name] || HelpCircle;
  return <Icon size={size} className={className} />;
}
