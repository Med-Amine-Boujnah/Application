import { useColorScheme } from 'react-native';

const clair = { fond: '#e7e4df', carte: '#ffffff', encre: '#141210', discret: '#5f5952', trait: '#d5d0c8', doux: '#f1efeb', creux: '#d9d5ce', brique: '#c8371e', texteBrique: '#b22d16' };
const sombre: typeof clair = { fond: '#171513', carte: '#24211e', encre: '#f4f0ea', discret: '#b3aba1', trait: '#3b3732', doux: '#302c28', creux: '#302c28', brique: '#c8371e', texteBrique: '#ff8f76' };
export const useTheme = () => (useColorScheme() === 'dark' ? sombre : clair);
