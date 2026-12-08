import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Quote } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { exporterDevisPdf, ouvrirDevisPdf } from '../utils/exportQuotePdf';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Page Panier & Génération de Devis officiel (mise en page 2 colonnes).
   --------------------------------------------------------------- */

interface CartAndQuotePageProps {
  onNavigate: Navigate;
}

const formateurDate = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

function formaterDate(iso: string): string {
  return formateurDate.format(new Date(iso));
}

function formaterDateValidite(iso: string): string {
  const echeance = new Date(iso);
  echeance.setDate(echeance.getDate() + 30);
  return formateurDate.format(echeance);
}

/* ---------------- Feuille de devis officielle imprimable ---------------- */

function ApercuDevis({ devis }: { devis: Quote }) {
  return (
    <article
      aria-label={`Devis officiel ${devis.numeroDevis}`}
      className="quote-sheet rounded-2xl border border-border-subtle bg-paper p-8 text-ink shadow-xs md:p-10 dark:border-[#27272A]"
    >
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-6">
        <div>
          <p className="font-serif text-3xl font-bold tracking-[0.12em]">
            <span className="font-sans text-accent">3D</span> weapons
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-ink/60">
            Plateforme d&apos;armement &amp; ingénierie 3D
          </p>
          <p className="mt-2 text-xs text-ink/60">ENSPD · Groupe 207 · Service Commercial Agréé</p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
            Devis commercial officiel
          </p>
          <p className="mt-1 font-mono text-2xl font-bold">{devis.numeroDevis}</p>
          <p className="mt-2 text-xs text-ink/70">Émis le : {formaterDate(devis.date)}</p>
          <p className="text-xs text-ink/70">Valable jusqu&apos;au : {formaterDateValidite(devis.date)}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-2 dark:border-[#27272A]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink/60">
            Destinataire
          </p>
          <p className="mt-1 font-semibold">{devis.client.nom}</p>
          <p className="text-sm text-ink/75">{devis.client.email}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink/60">
            Habilitation / Licence d&apos;acquisition
          </p>
          <p className="mt-1 font-mono text-sm font-semibold">
            {devis.client.numeroLicence ?? 'Non renseignée'}
          </p>
          <p className="mt-0.5 text-xs text-ink/60">
            Profil : {devis.client.role === 'ARMORER' ? 'Armurier professionnel' : 'Acheteur agréé'}
          </p>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border-subtle text-left text-[11px] uppercase tracking-wider text-ink/60 dark:border-[#27272A]">
              <th className="py-2.5 pr-4">Désignation</th>
              <th className="py-2.5 pr-4">Type</th>
              <th className="py-2.5 pr-4 text-center">Qté</th>
              <th className="py-2.5 pr-4 text-right">Prix unitaire</th>
              <th className="py-2.5 text-right">Sous-total</th>
            </tr>
          </thead>
          <tbody>
            {devis.items.map((item) => (
              <tr
                key={item.id}
                className="border-b border-border-subtle/60 dark:border-[#27272A]/60"
              >
                <td className="py-3 pr-4">
                  <p className="font-medium">{item.nom}</p>
                  <p className="font-mono text-xs text-ink/55">{item.reference}</p>
                </td>
                <td className="py-3 pr-4 text-xs text-ink/70">
                  {item.partId ? 'Pièce détachée' : 'Arme complète'}
                </td>
                <td className="py-3 pr-4 text-center font-mono">{item.quantite}</td>
                <td className="py-3 pr-4 text-right font-mono">
                  {item.surDevis ? 'Sur devis' : formaterPrix(item.prixUnitaire)}
                </td>
                <td className="py-3 text-right font-mono font-semibold">
                  {item.surDevis ? 'Sur devis' : formaterPrix(item.prixUnitaire * item.quantite)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-col items-end gap-1 border-t border-border-subtle pt-4 dark:border-[#27272A]">
        <div className="flex w-full max-w-xs items-baseline justify-between">
          <span className="text-xs uppercase tracking-wider text-ink/60">
            Total articles à prix fixe
          </span>
          <span className="font-mono text-xl font-bold">{formaterPrix(devis.totalFixe)}</span>
        </div>
        {devis.contientSurDevis && (
          <p className="mt-2 max-w-md text-right text-xs text-amber-600 dark:text-amber-400">
            Ce devis comprend des matériels « Sur devis » soumis à étude technique et vérification
            d&apos;habilitation.
          </p>
        )}
      </div>
    </article>
  );
}

/* ---------------- Page principale Panier & Devis ---------------- */

export function CartAndQuotePage({ onNavigate }: CartAndQuotePageProps) {
  const { utilisateur, panier, devis, modifierQuantite, retirerDuPanier, viderPanier, genererDevis } =
    useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();

  const [devisSelectionneId, setDevisSelectionneId] = useState<string | null>(null);
  const [generationEnCours, setGenerationEnCours] = useState(false);
  const sectionApercu = useRef<HTMLElement>(null);

  const sousTotalFixe = panier
    .filter((item) => !item.surDevis)
    .reduce((total, item) => total + item.prixUnitaire * item.quantite, 0);

  const nombreArticlesSurDevis = panier
    .filter((item) => item.surDevis)
    .reduce((total, item) => total + item.quantite, 0);

  const contientSurDevis = nombreArticlesSurDevis > 0;
  const licenceValide = Boolean(utilisateur?.numeroLicence?.trim());

  const devisActif: Quote | undefined =
    devis.find((d) => d.id === devisSelectionneId) ?? devis[0];

  const lancerGeneration = async () => {
    if (!utilisateur) {
      toastError('Connectez-vous pour générer un devis officiel.', 'Authentification requise');
      return;
    }
    if (!licenceValide) {
      toastError(
        'Un numéro de licence valide est obligatoire pour émettre un devis.',
        'Licence manquante',
      );
      return;
    }
    if (panier.length === 0) {
      toastWarning('Votre panier est vide. Ajoutez une arme ou une pièce avant de générer un devis.');
      return;
    }

    setGenerationEnCours(true);
    try {
      const resultat = await genererDevis();
      if (!resultat.ok) {
        toastError(resultat.erreur, 'Génération refusée');
        return;
      }

      if (resultat.devis.contientSurDevis) {
        toastWarning(
          `Devis ${resultat.devis.numeroDevis} créé (inclut des éléments sur devis nécessitant étude technique).`,
          'Devis enregistré',
        );
      } else {
        toastSuccess(`Devis officiel ${resultat.devis.numeroDevis} généré avec succès.`, 'Devis généré');
      }

      setDevisSelectionneId(resultat.devis.id);
      window.setTimeout(() => {
        sectionApercu.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } finally {
      setGenerationEnCours(false);
    }
  };

  const imprimerDevis = () => {
    if (!devisActif) {
      toastWarning('Générez d’abord un devis officiel avant d’imprimer.', 'Aucun devis actif');
      return;
    }
    window.print();
  };

  const telechargerPdf = (quote?: Quote) => {
    const cible = quote ?? devisActif;
    if (!cible) {
      toastWarning('Générez d’abord un devis officiel avant d’exporter en PDF.', 'Aucun devis actif');
      return;
    }
    try {
      exporterDevisPdf(cible);
      toastSuccess(`Export PDF de ${cible.numeroDevis} téléchargé.`, 'PDF généré');
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : 'Erreur lors de la génération du PDF.',
        'Export PDF échoué',
      );
    }
  };

  const visualiserPdf = (quote: Quote) => {
    try {
      ouvrirDevisPdf(quote);
    } catch (e) {
      toastError(
        e instanceof Error ? e.message : 'Impossible d’ouvrir le PDF dans un nouvel onglet.',
        'Aperçu PDF échoué',
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* En-tête de page */}
      <div className="no-print mb-6 sm:mb-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'catalogue' })}
          className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Retour au catalogue
        </button>

        <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Panier &amp; Génération de Devis
        </h1>
        <p className="mt-1.5 text-sm text-ink/65">
          Vérifiez vos coordonnées d&apos;habilitation, ajustez les quantités et générez votre devis officiel.
        </p>
      </div>

      {/* ---------------- Mise en page 2 colonnes ---------------- */}
      <div className="no-print grid gap-8 lg:grid-cols-[1.65fr_1fr] lg:items-start">
        {/* Colonne gauche : Informations de contact + Détail de la demande */}
        <div className="space-y-6">
          {/* Bloc 1 : Informations de contact */}
          <section
            aria-label="Informations de contact"
            className="rounded-2xl border border-border-subtle bg-paper p-5 dark:border-[#27272A] dark:bg-[#141416]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3 dark:border-[#27272A]">
              <h2 className="flex items-center gap-2 font-sans text-sm font-bold uppercase tracking-wider text-ink">
                <UserCheck className="size-4 text-accent" aria-hidden />
                Informations de contact
              </h2>
              {utilisateur && licenceValide ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="size-3.5" aria-hidden />
                  Habilitation vérifiée
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-400">
                  <AlertCircle className="size-3.5" aria-hidden />
                  {utilisateur ? 'Licence manquante' : 'Non connecté'}
                </span>
              )}
            </div>

            {utilisateur ? (
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-ink/55">
                    Nom complet
                  </dt>
                  <dd className="mt-0.5 font-semibold text-ink">{utilisateur.nom}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-ink/55">
                    Profil
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {utilisateur.role === 'ARMORER' ? 'Armurier professionnel' : 'Acheteur agréé'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-ink/55">
                    Adresse e-mail
                  </dt>
                  <dd className="mt-0.5 text-ink/85">{utilisateur.email}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-ink/55">
                    Numéro de licence
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-ink">
                    {utilisateur.numeroLicence || (
                      <span className="font-sans text-xs text-red-600 dark:text-red-400">
                        Non renseigné (requis pour devis)
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-xs text-ink/65">
                Connectez-vous via le bouton <strong>Connexion</strong> en haut à droite pour associer
                votre numéro de licence à votre demande de devis.
              </p>
            )}
          </section>

          {/* Bloc 2 : Détail de la demande */}
          <section
            aria-label="Détail de la demande"
            className="overflow-hidden rounded-2xl border border-border-subtle bg-paper dark:border-[#27272A] dark:bg-[#141416]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-5 py-4 dark:border-[#27272A]">
              <h2 className="flex items-center gap-2 font-sans text-sm font-bold uppercase tracking-wider text-ink">
                <ShoppingBag className="size-4 text-accent" aria-hidden />
                Détail de la demande ({panier.length})
              </h2>

              {panier.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    viderPanier();
                    toastWarning('Le panier a été vidé.', 'Panier vidé');
                  }}
                  className="text-xs font-medium text-ink/60 transition-colors hover:text-red-600"
                >
                  Vider le panier
                </button>
              )}
            </div>

            {panier.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <ShoppingBag className="mx-auto size-8 text-ink/25" aria-hidden />
                <p className="mt-3 font-serif text-xl font-semibold">Votre panier est vide.</p>
                <p className="mt-1 text-xs text-ink/60">
                  Explorez le catalogue 3D pour ajouter des armes complètes ou des pièces détachées.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalogue' })}
                  className="mt-5 rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
                >
                  Parcourir le catalogue
                </button>
              </div>
            ) : (
              <>
                {/* Cartes empilées lisibles sur mobile (< md) */}
                <div className="divide-y divide-border-subtle/70 md:hidden dark:divide-[#27272A]/70">
                  {panier.map((item) => (
                    <div key={item.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{item.nom}</p>
                          <p className="font-mono text-[11px] text-ink/55">{item.reference}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => retirerDuPanier(item.id)}
                          aria-label={`Retirer ${item.nom}`}
                          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-ink/50 hover:bg-red-500/10 hover:text-red-600"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-ink/75 dark:border-[#27272A] dark:bg-[#09090B]">
                          {item.partId ? 'Pièce' : 'Arme'}
                        </span>
                        {item.surDevis ? (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                            Sur devis
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Prix fixe
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <div className="flex items-center rounded-lg border border-border-subtle dark:border-[#27272A]">
                          <button
                            type="button"
                            onClick={() => modifierQuantite(item.id, item.quantite - 1)}
                            aria-label={`Diminuer la quantité de ${item.nom}`}
                            className="flex size-10 items-center justify-center text-ink/70 hover:text-accent"
                          >
                            <Minus className="size-3.5" aria-hidden />
                          </button>
                          <span className="min-w-8 text-center font-mono text-xs font-semibold">
                            {item.quantite}
                          </span>
                          <button
                            type="button"
                            onClick={() => modifierQuantite(item.id, item.quantite + 1)}
                            aria-label={`Augmenter la quantité de ${item.nom}`}
                            className="flex size-10 items-center justify-center text-ink/70 hover:text-accent"
                          >
                            <Plus className="size-3.5" aria-hidden />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-[11px] text-ink/55">Sous-total</p>
                          <p className="font-mono text-sm font-bold text-ink">
                            {item.surDevis
                              ? 'Sur devis'
                              : formaterPrix(item.prixUnitaire * item.quantite)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tableau complet sur Desktop (>= md) */}
                <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface text-left text-[11px] uppercase tracking-wider text-ink/55 dark:border-[#27272A] dark:bg-[#09090B]">
                      <th className="px-5 py-3">Article</th>
                      <th className="px-3 py-3">Type &amp; Statut</th>
                      <th className="px-3 py-3 text-center">Quantité</th>
                      <th className="px-3 py-3 text-right">Prix unit.</th>
                      <th className="px-5 py-3 text-right">Sous-total</th>
                      <th className="px-3 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/70 dark:divide-[#27272A]/70">
                    {panier.map((item) => (
                      <tr key={item.id} className="align-middle">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-ink">{item.nom}</p>
                          <p className="font-mono text-[11px] text-ink/55">{item.reference}</p>
                        </td>

                        <td className="px-3 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-ink/75 dark:border-[#27272A] dark:bg-[#09090B]">
                              {item.partId ? 'Pièce' : 'Arme'}
                            </span>
                            {item.surDevis ? (
                              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                Sur devis
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Prix fixe
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-4">
                          <div className="mx-auto flex w-fit items-center rounded-lg border border-border-subtle dark:border-[#27272A]">
                            <button
                              type="button"
                              onClick={() => modifierQuantite(item.id, item.quantite - 1)}
                              aria-label={`Diminuer la quantité de ${item.nom}`}
                              className="flex size-7 items-center justify-center text-ink/70 transition-colors hover:text-accent"
                            >
                              <Minus className="size-3" aria-hidden />
                            </button>
                            <span className="min-w-7 text-center font-mono text-xs font-semibold">
                              {item.quantite}
                            </span>
                            <button
                              type="button"
                              onClick={() => modifierQuantite(item.id, item.quantite + 1)}
                              aria-label={`Augmenter la quantité de ${item.nom}`}
                              className="flex size-7 items-center justify-center text-ink/70 transition-colors hover:text-accent"
                            >
                              <Plus className="size-3" aria-hidden />
                            </button>
                          </div>
                        </td>

                        <td className="px-3 py-4 text-right font-mono text-xs text-ink/80">
                          {item.surDevis ? 'Sur devis' : formaterPrix(item.prixUnitaire)}
                        </td>

                        <td className="px-5 py-4 text-right font-mono text-xs font-bold text-ink">
                          {item.surDevis
                            ? 'Sur devis'
                            : formaterPrix(item.prixUnitaire * item.quantite)}
                        </td>

                        <td className="px-3 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => retirerDuPanier(item.id)}
                            aria-label={`Retirer ${item.nom}`}
                            className="rounded-lg p-1.5 text-ink/45 transition-colors hover:bg-red-500/10 hover:text-red-600"
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Colonne droite : Résumé du devis */}
        <aside
          aria-label="Résumé du devis"
          className="rounded-2xl border border-border-subtle bg-paper p-6 shadow-xs lg:sticky lg:top-24 dark:border-[#27272A] dark:bg-[#141416]"
        >
          <h2 className="font-serif text-2xl font-bold text-ink">Résumé du devis</h2>

          <dl className="mt-5 space-y-3 border-b border-border-subtle pb-5 text-sm dark:border-[#27272A]">
            <div className="flex items-center justify-between">
              <dt className="text-ink/65">Articles à prix fixe</dt>
              <dd className="font-mono font-bold text-ink">{formaterPrix(sousTotalFixe)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink/65">Éléments sur devis</dt>
              <dd className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {nombreArticlesSurDevis} article{nombreArticlesSurDevis > 1 ? 's' : ''}
              </dd>
            </div>
          </dl>

          {contientSurDevis && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
              <p>
                Votre demande inclut des articles <strong>Sur devis</strong> nécessitant une étude
                technique et une validation d&apos;habilitation.
              </p>
            </div>
          )}

          {!licenceValide && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-600/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-500" aria-hidden />
              <p>
                {utilisateur
                  ? 'Votre profil ne comporte pas de numéro de licence.'
                  : 'Connectez-vous avec un compte habilité pour valider un devis.'}
              </p>
            </div>
          )}

          {/* Bouton principal orange */}
          <button
            type="button"
            disabled={generationEnCours}
            onClick={() => void lancerGeneration()}
            className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-dark disabled:opacity-50"
          >
            <FileText className="size-4" aria-hidden />
            {generationEnCours ? 'Enregistrement…' : 'Générer le devis officiel'}
          </button>

          {/* Deux boutons secondaires côte à côte : Imprimer & Exporter en PDF */}
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={imprimerDevis}
              className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <Printer className="size-3.5" aria-hidden />
              Imprimer
            </button>
            <button
              type="button"
              onClick={() => telechargerPdf()}
              className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A] dark:bg-[#09090B]"
            >
              <Download className="size-3.5" aria-hidden />
              Exporter en PDF
            </button>
          </div>
        </aside>
      </div>

      {/* ---------------- Aperçu & Historique des devis générés ---------------- */}
      {devisActif && (
        <section
          ref={sectionApercu}
          aria-label="Aperçu du devis officiel"
          className="mt-12 scroll-mt-24"
        >
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-bold">Devis officiel généré</h2>
              {devis.length > 1 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {devis.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDevisSelectionneId(d.id)}
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                        d.id === devisActif.id
                          ? 'border-ink bg-ink text-paper'
                          : 'border-border-subtle text-ink/70 hover:border-accent hover:text-accent dark:border-[#27272A]'
                      }`}
                    >
                      {d.numeroDevis}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => visualiserPdf(devisActif)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Ouvrir le PDF
              </button>
              <button
                type="button"
                onClick={() => telechargerPdf(devisActif)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
              >
                <Download className="size-3.5" aria-hidden />
                Télécharger PDF
              </button>
            </div>
          </div>

          <ApercuDevis devis={devisActif} />
        </section>
      )}
    </div>
  );
}
