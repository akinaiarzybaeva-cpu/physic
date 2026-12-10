/* Башталышы: адегенде тил, анан калган модулдар (алар жүктөлгөндө эле t() колдонот). */
import './styles/base.css';
import './styles/components.css';
import { loadLang } from './core/i18n.js';

loadLang().then(() => import('./main.js'));
