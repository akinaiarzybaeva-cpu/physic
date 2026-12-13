/* Lucide иконкалары SVG тексти катары: icon('Sun'). Колдонулгандары гана сайтка кирет. */
import {
  Activity, ArrowDown, Award, Bot, Brain, Car, CircleHelp, CircuitBoard, Droplets, Flame, FlaskConical, Gamepad2, Gauge, Globe,
  GraduationCap, House, Image, Lightbulb, Map as MapIcon, Moon, MoveRight, Orbit, Puzzle, Rocket, Scale, SearchX, Sigma, Star, Sun, SunMoon,
  Target, Timer, Trophy, User, Weight, Zap, Lock, Eye, EyeOff, ShieldCheck, LogOut, Upload, CircleCheck, Users, Atom, Sparkles,
  Wallet, CircleAlert, QrCode, MessageCircle, Download,
} from 'lucide';

const ICONS = {
  Activity, ArrowDown, Award, Bot, Brain, Car, CircleHelp, CircuitBoard, Droplets, Flame, FlaskConical, Gamepad2, Gauge, Globe,
  GraduationCap, House, Image, Lightbulb, Map: MapIcon, Moon, MoveRight, Orbit, Puzzle, Rocket, Scale, SearchX, Sigma, Star, Sun, SunMoon,
  Target, Timer, Trophy, User, Weight, Zap, Lock, Eye, EyeOff, ShieldCheck, LogOut, Upload, CircleCheck, Users, Atom, Sparkles,
  Wallet, CircleAlert, QrCode, MessageCircle, Download,
};

export function icon(name, size = 20) {
  const body = ICONS[name].map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
