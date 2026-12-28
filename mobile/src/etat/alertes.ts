import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { dateLocale, semaineDuBilan } from '../domaine/dates';
import type { Reglages } from '../domaine/types';

const natif = Platform.OS !== 'web';
const CANAL = 'rappels';

if (natif)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });

export async function alertesAutorisees() {
  return natif && (await Notifications.getPermissionsAsync()).granted;
}
export async function demanderAlertes() {
  if (!natif) return false;
  await canal();
  return (await Notifications.requestPermissionsAsync()).granted;
}
/** Android n'affiche la demande d'autorisation qu'une fois un canal créé. */
// eslint-disable-next-line import/namespace -- AndroidImportance existe, la règle ne suit pas ce réexport
const canal = () => Notifications.setNotificationChannelAsync(CANAL, { name: 'Bilan et rappels', importance: Notifications.AndroidImportance.DEFAULT });

/** Alertes locales : elles se déclenchent hors connexion. Aucun montant n'y figure, l'écran verrouillé reste discret. */
export async function programmerAlertes(r: Reglages) {
  if (!(await alertesAutorisees())) return;
  await canal();
  const [hour, minute] = r.bilanHeure.split(':').map(Number);
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (r.bilanActif)
    await Notifications.scheduleNotificationAsync({
      identifier: 'bilan',
      content: { title: 'Ton bilan de la semaine est prêt', body: "Ouvre l'application pour voir tes dépenses.", data: { type: 'bilan' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.bilanJour + 1, hour, minute, channelId: CANAL },
    });
  if (r.rappelSoir)
    await Notifications.scheduleNotificationAsync({
      identifier: 'soir',
      content: { title: 'As-tu tout noté aujourd’hui ?', body: 'Ajoute tes dépenses du jour en quelques secondes.', data: { type: 'saisie' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 21, minute: 0, channelId: CANAL },
    });
}

/** Ouvre le bon écran quand l'alerte est touchée, application fermée ou non. */
export function suivreAlertes(ouvrir: (cible: { bilan: string } | 'saisie') => void) {
  if (!natif) return () => {};
  const traiter = (n: Notifications.Notification) => {
    const type = n.request.content.data?.type;
    // La date est en secondes ou en millisecondes selon le système.
    const recue = new Date(n.date < 1e12 ? n.date * 1000 : n.date);
    if (type === 'bilan') ouvrir({ bilan: semaineDuBilan(dateLocale(recue)) });
    if (type === 'saisie') ouvrir('saisie');
    Notifications.clearLastNotificationResponse();
  };
  const derniere = Notifications.getLastNotificationResponse();
  if (derniere) traiter(derniere.notification);
  const abonnement = Notifications.addNotificationResponseReceivedListener((r) => traiter(r.notification));
  return () => abonnement.remove();
}
