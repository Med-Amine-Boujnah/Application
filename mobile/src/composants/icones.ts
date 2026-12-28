// Un import par icône : le paquet complet alourdirait le démarrage.
import BookOpen from 'lucide-react-native/icons/book-open';
import Car from 'lucide-react-native/icons/car';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import House from 'lucide-react-native/icons/house';
import Receipt from 'lucide-react-native/icons/receipt';
import Shapes from 'lucide-react-native/icons/shapes';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import Tag from 'lucide-react-native/icons/tag';
import Ticket from 'lucide-react-native/icons/ticket';
import Users from 'lucide-react-native/icons/users';

export { default as FlecheBas } from 'lucide-react-native/icons/arrow-down-left';
export { default as Droite } from 'lucide-react-native/icons/chevron-right';
export { default as Gauche } from 'lucide-react-native/icons/chevron-left';
export { default as Effacer } from 'lucide-react-native/icons/delete';
export { default as Plus } from 'lucide-react-native/icons/plus';
export { default as Portefeuille } from 'lucide-react-native/icons/wallet';
export { default as Roue } from 'lucide-react-native/icons/settings';
export { default as Fermer } from 'lucide-react-native/icons/x';
export { House as Maison };

export const ICONES_CATEGORIES: Record<string, typeof Tag> = {
  panier: ShoppingBasket, voiture: Car, maison: House, recu: Receipt, coeur: HeartPulse, groupe: Users, ticket: Ticket, livre: BookOpen, formes: Shapes, etiquette: Tag,
};
