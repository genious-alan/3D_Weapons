import type { User } from '../types/domain';

/* ---------------------------------------------------------------
   Profils de test permettant de basculer rapidement entre
   les rôles pendant le développement et la démonstration.
   --------------------------------------------------------------- */

export const ACHETEUR_TEST: User = {
  id: 'usr-buyer-demo',
  nom: 'Acheteur agréé (démo)',
  email: 'acheteur@3dweapons.test',
  role: 'BUYER',
  numeroLicence: 'LIC-CM-2026-0417',
};

export const ARMURIER_TEST: User = {
  id: 'usr-armorer-demo',
  nom: 'Armurier (démo)',
  email: 'armurier@3dweapons.test',
  role: 'ARMORER',
  numeroLicence: 'ARM-CM-2026-0032',
};
