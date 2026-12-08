import { useRef, useState } from 'react';
import {
  AlertCircle,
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
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { Quote } from '../types/domain';
import type { Navigate } from '../types/navigation';
import { exporterDevisPdf, ouvrirDevisPdf } from '../utils/exportQuotePdf';
import { formaterPrix } from '../utils/format';

/* ---------------------------------------------------------------
   Module Panier et Génération de Devis officiel.
   --------------------------------------------------------------- */

interface CartAndQuotePageProps {
  onNavigate: Navigate;
}

const formateurDate = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

/** Formate une date ISO en français (ex. « 08 décembre 2026 »). */
function formaterDate(iso: string): string {
  return formateurDate.format(new Date(iso));
}

/** Calcule la date d'échéance (validité 30 jours) à partir d'une date ISO. */
function formaterDateValidite(iso: string): string {
  const echeance = new Date(iso);
  echeance.setDate(echeance.getDate() + 30);
  return formateurDate.format(echeance);
}

/* ---------------- Feuille de devis officielle ---------------- */

function ApercuDevis({ devis }: { devis: Quote }) {
  return (
    <article
      aria-label={`Devis officiel ${devis.numeroDevis}`}
      className="quote-sheet border border-ink bg-paper p-8 md:p-10"
    >
      {/* En-tête éditorial */}
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-ink pb-6">
        <div>
          <p className="font-serif text-3xl font-bold tracking-[0.18em]">3D WEAPONS</p>
          <p className="mt-1 text-xs uppercase tracking-[0.22em] text-ink/60">
            Plateforme d&apos;armement &amp; ingénierie 3D
          </p>
          <p className="mt-2 text-xs text-ink/60">ENSPD · Groupe 207 · Service Commercial Agréé</p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-dark">
            Devis commercial officiel
          </p>
          <p className="mt-1 font-mono text-2xl font-bold">{devis.numeroDevis}</p>
          <p className="mt-2 text-xs text-ink/70">Émis le : {formaterDate(devis.date)}</p>
          <p className="text-xs text-ink/70">Valable jusqu&apos;au : {formaterDateValidite(devis.date)}</p>
        </div>
      </div>

      {/* Coordonnées client & licence */}
      <div className="mt-6 grid gap-4 border border-ink bg-[#FAFAFA] p-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink/60">Destinataire</p>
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
            Statut : {devis.client.role === 'BUYER' ? 'Acheteur agréé (Licenced Buyer)' : 'Armurier'}
          </p>
        </div>
      </div>

      {/* Tableau des articles */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-ink bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-ink/70">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Référence
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Désignation
              </th>
              <th scope="col" className="px-3 py-2.5 text-center font-semibold">
                Qté
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                Prix unitaire
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                Total ligne
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/20">
            {devis.items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-ink/70">{item.reference}</td>
                <td className="px-3 py-3">
                  <p className="font-medium">{item.nom}</p>
                  <p className="mt-0.5 text-[11px] text-ink/60">
                    {item.partId ? 'Pièce détachée' : 'Arme complète'}
                    {item.surDevis ? ' · Chiffrage complémentaire requis' : ' · Tarif fixe'}
                  </p>
                </td>
                <td className="px-3 py-3 text-center font-mono">{item.quantite}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs">
                  {item.surDevis ? (
                    <span className="bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-paper">
                      Sur devis
                    </span>
                  ) : (
                    formaterPrix(item.prixUnitaire)
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs font-semibold">
                  {item.surDevis ? 'À chiffrer' : formaterPrix(item.prixUnitaire * item.quantite)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Récapitulatif financier du devis */}
      <div className="mt-6 flex flex-col items-end gap-3 border-t border-ink pt-5">
        <div className="flex w-full max-w-sm items-baseline justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-ink/70">
            Sous-total articles à prix fixe
          </span>
          <span className="font-mono text-xl font-bold">{formaterPrix(devis.totalFixe)}</span>
        </div>

        {devis.contientSurDevis && (
          <div className="w-full max-w-lg border border-ink bg-[#FAFAFA] px-4 py-3 text-xs leading-relaxed">
            <span className="font-semibold uppercase tracking-wider">Note sur les articles « Sur devis » : </span>
            Ce document comprend un ou plusieurs équipements réglementés dont le tarif définitif sera
            communiqué par un armurier après vérification de votre dossier d&apos;habilitation.
          </div>
        )}
      </div>

      {/* Mentions légales et validité */}
      <footer className="mt-8 grid gap-6 border-t border-ink/40 pt-5 text-xs text-ink/70 sm:grid-cols-2">
        <div>
          <p className="font-semibold uppercase tracking-wider text-ink">Conditions de validité</p>
          <p className="mt-1 leading-relaxed">
            Devis valable 30 jours à compter de sa date d&apos;émission. Toute commande définitive est
            soumise à la vérification réglementaire de la licence d&apos;acquisition en cours de validité.
          </p>
        </div>
        <div className="sm:text-right">
          <p className="font-semibold uppercase tracking-wider text-ink">Bon pour accord</p>
          <p className="mt-1">Signature et cachet de l&apos;acheteur agréé :</p>
          <div className="mt-6 inline-block w-48 border-b border-ink/60" aria-hidden />
        </div>
      </footer>
    </article>
  );
}

/* ---------------- Page principale ---------------- */

export function CartAndQuotePage({ onNavigate }: CartAndQuotePageProps) {
  const { utilisateur, panier, devis, modifierQuantite, retirerDuPanier, viderPanier, genererDevis } = useApp();
  const { toastSuccess, toastWarning, toastError } = useToast();
  const [devisSelectionneId, setDevisSelectionneId] = useState<string | null>(null);
  const [erreurDevis, setErreurDevis] = useState<string | null>(null);
  const [erreurPdf, setErreurPdf] = useState<string | null>(null);
  const sectionApercu = useRef<HTMLElement>(null);

  const sousTotalFixe = panier
    .filter((item) => !item.surDevis)
    .reduce((total, item) => total + item.prixUnitaire * item.quantite, 0);
  const nombreArticlesSurDevis = panier
    .filter((item) => item.surDevis)
    .reduce((total, item) => total + item.quantite, 0);
  const contientSurDevis = nombreArticlesSurDevis > 0;

  const licenceValide = Boolean(utilisateur?.numeroLicence?.trim());
  const peutGenerer = Boolean(utilisateur && licenceValide && panier.length > 0);

  // Affiche le devis sélectionné, ou le dernier devis généré s'il en existe un.
  const devisActif: Quote | undefined =
    devis.find((d) => d.id === devisSelectionneId) ?? devis[devis.length - 1];

  const lancerGeneration = async () => {
    setErreurDevis(null);
    setErreurPdf(null);
    const resultat = await genererDevis();
    if (!resultat.ok) {
      setErreurDevis(resultat.erreur);
      toastError(resultat.erreur, 'Génération de devis refusée');
      return;
    }
    if (resultat.devis.contientSurDevis) {
      toastWarning(
        `Devis ${resultat.devis.numeroDevis} créé (contient des articles sur devis).`,
        'Devis enregistré',
      );
    } else {
      toastSuccess(`Devis ${resultat.devis.numeroDevis} enregistré avec succès.`, 'Devis généré');
    }
    setDevisSelectionneId(resultat.devis.id);
    window.setTimeout(() => {
      sectionApercu.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const telechargerPdf = (quote: Quote) => {
    setErreurPdf(null);
    try {
      exporterDevisPdf(quote);
    } catch (e) {
      setErreurPdf(e instanceof Error ? e.message : 'Erreur lors de la génération du PDF.');
    }
  };

  const visualiserPdf = (quote: Quote) => {
    setErreurPdf(null);
    try {
      ouvrirDevisPdf(quote);
    } catch (e) {
      setErreurPdf(e instanceof Error ? e.message : 'Impossible d’ouvrir le PDF dans un nouvel onglet.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      {/* En-tête de page (masqué à l'impression) */}
      <div className="no-print">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'catalogue' })}
          className="mb-6 inline-flex items-center gap-2 border border-ink px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Retour au catalogue
        </button>

        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent-dark">
              Panier &amp; Devis
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold md:text-5xl">
              Votre sélection &amp; devis officiel
            </h1>
          </div>

          {panier.length > 0 && (
            <button
              type="button"
              onClick={viderPanier}
              className="inline-flex items-center gap-2 border border-ink px-3.5 py-2 text-xs font-medium uppercase tracking-wider transition-colors hover:bg-ink hover:text-paper"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Vider le panier
            </button>
          )}
        </header>

        {/* Section 1 : Panier + Récapitulatif financier */}
        <section aria-label="Gestion du panier" className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[2fr_1fr] lg:items-start">
          {/* Liste des articles */}
          <div className="border border-ink bg-paper">
            <div className="flex items-center justify-between border-b border-ink px-5 py-3.5">
              <h2 className="font-serif text-xl font-semibold">Articles sélectionnés</h2>
              <span className="font-mono text-xs text-ink/60">
                {panier.length} ligne{panier.length > 1 ? 's' : ''}
              </span>
            </div>

            {panier.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <ShoppingBag className="mx-auto size-8 text-ink/40" aria-hidden />
                <p className="mt-3 font-serif text-2xl">Votre panier est vide.</p>
                <p className="mt-1 text-sm text-ink/60">
                  Parcourez le catalogue pour ajouter une arme complète ou une pièce détachée.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalogue' })}
                  className="mt-6 bg-accent px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark"
                >
                  Explorer le catalogue
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink bg-[#FAFAFA] text-[11px] uppercase tracking-wider text-ink/70">
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        Article
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                        Prix unitaire
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-center font-semibold">
                        Quantité
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                        Sous-total
                      </th>
                      <th scope="col" className="w-11 px-2 py-2.5">
                        <span className="sr-only">Supprimer</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/20">
                    {panier.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-ink/60">{item.reference}</span>
                            <span className="border border-ink/40 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ink/70">
                              {item.partId ? 'Pièce détachée' : 'Arme complète'}
                            </span>
                            {item.surDevis ? (
                              <span className="bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-paper">
                                Sur devis
                              </span>
                            ) : (
                              <span className="border border-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-dark">
                                Prix fixe
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-semibold">{item.nom}</p>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle font-mono text-xs">
                          {item.surDevis ? 'Sur devis' : formaterPrix(item.prixUnitaire)}
                        </td>

                        <td className="px-3 py-3.5 align-middle">
                          <div className="mx-auto flex w-fit items-center border border-ink">
                            <button
                              type="button"
                              onClick={() => modifierQuantite(item.id, item.quantite - 1)}
                              aria-label={`Diminuer la quantité de ${item.nom}`}
                              className="flex size-7 items-center justify-center transition-colors hover:bg-ink hover:text-paper"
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
                              className="flex size-7 items-center justify-center transition-colors hover:bg-ink hover:text-paper"
                            >
                              <Plus className="size-3.5" aria-hidden />
                            </button>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle font-mono text-xs font-semibold">
                          {item.surDevis ? 'À chiffrer' : formaterPrix(item.prixUnitaire * item.quantite)}
                        </td>

                        <td className="px-2 py-3.5 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => retirerDuPanier(item.id)}
                            aria-label={`Retirer ${item.nom} du panier`}
                            title="Supprimer la ligne"
                            className="inline-flex size-7 items-center justify-center border border-transparent text-ink/60 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Récapitulatif financier & Validation du devis */}
          <aside className="border border-ink bg-paper p-5">
            <h2 className="font-serif text-xl font-semibold">Récapitulatif financier</h2>

            <dl className="mt-4 space-y-3 border-y border-ink py-4 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink/70">Sous-total prix fixe</dt>
                <dd className="font-mono text-lg font-bold">{formaterPrix(sousTotalFixe)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink/70">Articles sur devis</dt>
                <dd className="font-mono text-xs font-semibold">
                  {contientSurDevis
                    ? `${nombreArticlesSurDevis} article${nombreArticlesSurDevis > 1 ? 's' : ''}`
                    : 'Aucun'}
                </dd>
              </div>
            </dl>

            {contientSurDevis && (
              <div className="mt-4 flex gap-2 border border-ink bg-[#FAFAFA] p-3 text-xs leading-relaxed">
                <AlertCircle className="size-4 shrink-0 text-accent-dark" aria-hidden />
                <p>
                  Ce panier inclut des éléments marqués <strong>Sur devis</strong> nécessitant un
                  chiffrage complémentaire par l&apos;armurier.
                </p>
              </div>
            )}

            {/* Vérification de la licence utilisateur */}
            <div className="mt-4 border border-ink/40 bg-[#FAFAFA] p-3 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="size-4 text-accent-dark" aria-hidden />
                Habilitation active
              </div>
              {utilisateur ? (
                <div className="mt-1.5 space-y-0.5 text-ink/75">
                  <p>{utilisateur.nom}</p>
                  <p className="font-mono">
                    Licence : {licenceValide ? utilisateur.numeroLicence : 'Manquante'}
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-ink/70">Aucun profil connecté.</p>
              )}
            </div>

            {utilisateur && !licenceValide && (
              <p className="mt-3 text-xs font-medium text-accent-dark">
                Un numéro de licence valide est obligatoire pour générer un devis officiel.
              </p>
            )}

            {panier.length === 0 && (
              <p className="mt-3 text-xs text-ink/60">
                Ajoutez au moins une arme ou une pièce détachée pour générer un devis.
              </p>
            )}

            {erreurDevis && (
              <p role="alert" className="mt-3 text-xs font-medium text-accent-dark">
                {erreurDevis}
              </p>
            )}

            <button
              type="button"
              onClick={lancerGeneration}
              disabled={!peutGenerer}
              className="mt-5 flex w-full items-center justify-center gap-2 bg-accent px-4 py-3 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-35"
            >
              <FileText className="size-4" aria-hidden />
              Générer le devis officiel
            </button>
          </aside>
        </section>
      </div>

      {/* Section 2 : Aperçu officiel du devis (zone imprimable) */}
      {devisActif && (
        <section ref={sectionApercu} aria-label="Aperçu du devis officiel" className="mt-12 scroll-mt-24">
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-ink pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent-dark">
                Document prêt pour export
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold">Aperçu du devis {devisActif.numeroDevis}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {devis.length > 1 && (
                <label className="flex items-center gap-2 text-xs">
                  <span className="uppercase tracking-wider text-ink/60">Historique :</span>
                  <select
                    value={devisActif.id}
                    onChange={(e) => setDevisSelectionneId(e.target.value)}
                    className="border border-ink bg-paper px-2.5 py-2 font-mono text-xs outline-none focus:border-accent"
                  >
                    {[...devis].reverse().map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.numeroDevis} ({formaterDate(d.date)})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <button
                type="button"
                onClick={() => telechargerPdf(devisActif)}
                className="inline-flex items-center gap-2 bg-accent px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent-dark"
              >
                <Download className="size-4" aria-hidden />
                Télécharger PDF
              </button>

              <button
                type="button"
                onClick={() => visualiserPdf(devisActif)}
                className="inline-flex items-center gap-2 border border-ink bg-paper px-4 py-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
              >
                <ExternalLink className="size-4" aria-hidden />
                Ouvrir le PDF
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 border border-ink bg-paper px-4 py-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper"
              >
                <Printer className="size-4" aria-hidden />
                Imprimer
              </button>
            </div>
          </div>

          {erreurPdf && (
            <p role="alert" className="no-print mb-4 border border-accent bg-accent/10 px-4 py-2 text-xs font-medium text-accent-dark">
              {erreurPdf}
            </p>
          )}

          <ApercuDevis devis={devisActif} />
        </section>
      )}
    </div>
  );
}
