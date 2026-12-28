import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { creerDepot, migrer } from './depot';

const CLE = 'cle-base';

async function cleDeChiffrement() {
  const existante = await SecureStore.getItemAsync(CLE);
  if (existante) return existante;
  const octets = await Crypto.getRandomBytesAsync(32);
  const cle = Array.from(octets, (o) => o.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(CLE, cle, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
  return cle;
}

/**
 * Ouvre la base chiffrée. SQLite ignore « PRAGMA key » sans erreur quand SQLCipher est absent :
 * on vérifie donc sa présence, et seuls Expo Go et l'aperçu web, réservés aux essais, s'en passent.
 */
export async function ouvrirDepot() {
  const bdd = await SQLite.openDatabaseAsync('budget.db');
  let chiffree = false;
  if (Platform.OS !== 'web') {
    chiffree = !!(await bdd.getFirstAsync('PRAGMA cipher_version'));
    if (chiffree) await bdd.execAsync(`PRAGMA key = "x'${await cleDeChiffrement()}'"`);
    else if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) throw new Error('Le chiffrement de la base est absent de cette version.');
  }
  await migrer(bdd);
  return { depot: creerDepot(bdd, () => Crypto.randomUUID()), chiffree };
}
