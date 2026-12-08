import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  HelpCircle,
  Mail,
  Scale,
  Send,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';
import type { HelpTab, Navigate } from '../types/navigation';

/* ---------------------------------------------------------------
   Page Aide, Support & Informations Légales (4 onglets).
   --------------------------------------------------------------- */

interface HelpAndLegalPageProps {
  activeTab: HelpTab;
  onNavigate: Navigate;
}

interface OngletConfig {
  id: HelpTab;
  libelle: string;
  description: string;
}

const ONGLETS: OngletConfig[] = [
  { id: 'faq', libelle: "Centre d'aide & FAQ", description: 'Questions fréquentes' },
  { id: 'contact', libelle: 'Nous contacter', description: 'Support & assistance' },
  {
    id: 'confidentialite',
    libelle: 'Politique de confidentialité',
    description: 'Conformité Cameroun',
  },
  { id: 'mentions', libelle: 'Mentions légales & CGU', description: 'Cadre académique' },
];

const QUESTIONS_FAQ = [
  {
    id: 'faq-3d',
    question: 'Comment inspecter une arme en 3D pas à pas ?',
    reponse:
      "Depuis le catalogue, cliquez sur « Voir la fiche » sur l'arme souhaitée. Dans l'explorateur 3D, faites glisser pour pivoter à 360°, utilisez les boutons + / − pour zoomer et la capsule sombre en bas de l'écran (« Pièce précédente », « Pièce suivante » ou les points orange) pour éclater l'arme pièce par pièce. Vous pouvez aussi cliquer directement sur un maillage 3D ou sur une ligne de la nomenclature à droite.",
  },
  {
    id: 'faq-statut',
    question: 'Quelle est la différence entre le statut « Disponible » et « Sur devis » ?',
    reponse:
      "Les matériels « Disponible » (généralement de catégorie Civile) affichent un prix unitaire fixe directement totalisé dans votre devis. Les matériels « Sur devis » (notamment de catégorie Militaire) nécessitent une étude technique et une vérification approfondie d'habilitation avant tarification définitive.",
  },
  {
    id: 'faq-glb',
    question: "Comment ajouter un modèle 3D (.glb) en tant qu'Armurier ?",
    reponse:
      "Connectez-vous avec un compte de profil Armurier professionnel disposant d'un numéro d'habilitation, ouvrez l'onglet « Espace Armurier », puis cliquez sur « + Ajouter une nouvelle arme ». Importez votre fichier glTF binaire (.glb) : les maillages nommés sont détectés automatiquement, puis vous pouvez ajuster chaque pièce (rôle, prix, axe d'éclatement) avant publication dans Supabase.",
  },
  {
    id: 'faq-pdf',
    question: 'Comment exporter ou imprimer un devis officiel en PDF ?',
    reponse:
      "Après avoir ajouté vos armes ou pièces remplaçables au panier, rendez-vous dans « Devis », vérifiez votre numéro de licence puis cliquez sur « Générer le devis officiel ». Une fois enregistré, utilisez les boutons « Exporter en PDF » (téléchargement direct) ou « Imprimer » pour obtenir un document formaté A4 prêt à être archivé.",
  },
  {
    id: 'faq-licence',
    question: "Pourquoi un numéro de licence est-il exigé lors de la génération d'un devis ?",
    reponse:
      "La plateforme 3D Weapons applique un contrôle d'habilitation strict (RBAC). Le numéro de licence d'acquisition ou d'habilitation armement est automatiquement inscrit sur chaque devis officiel afin d'assurer la traçabilité réglementaire de la demande.",
  },
] as const;

type ObjetContact = 'Assistance technique' | 'Question devis' | 'Protection des données';

function IconeOnglet({ id, className }: { id: HelpTab; className: string }) {
  switch (id) {
    case 'faq':
      return <HelpCircle className={className} aria-hidden />;
    case 'contact':
      return <Mail className={className} aria-hidden />;
    case 'confidentialite':
      return <Shield className={className} aria-hidden />;
    case 'mentions':
      return <Scale className={className} aria-hidden />;
  }
}

export function HelpAndLegalPage({ activeTab, onNavigate }: HelpAndLegalPageProps) {
  const { utilisateur } = useApp();
  const { toastSuccess, toastError } = useToast();

  // FAQ : première question ouverte par défaut
  const [faqOuverteId, setFaqOuverteId] = useState<string | null>(QUESTIONS_FAQ[0].id);

  // Formulaire de contact
  const [nom, setNom] = useState(utilisateur?.nom ?? '');
  const [email, setEmail] = useState(utilisateur?.email ?? '');
  const [objet, setObjet] = useState<ObjetContact>('Assistance technique');
  const [message, setMessage] = useState('');

  const envoyerMessage = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!nom.trim() || !email.trim() || !message.trim()) {
      toastError('Veuillez renseigner votre nom, votre e-mail et votre message.', 'Champs requis');
      return;
    }

    toastSuccess(
      `Votre demande (« ${objet} ») a bien été transmise à support@3dweapons.cm. Notre équipe vous répondra sous 24 à 48h ouvrées.`,
      'Message envoyé',
    );
    setMessage('');
  };

  const classeChamp =
    'mt-1.5 w-full rounded-lg border border-border-subtle bg-paper px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-accent dark:border-[#27272A] dark:bg-[#09090B]';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'catalogue' })}
        className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent dark:border-[#27272A]"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Retour au catalogue
      </button>

      <header className="border-b border-border-subtle pb-6 dark:border-[#27272A]">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
          Support &amp; Conformité
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Aide, Support &amp; Informations Légales
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink/65">
          Retrouvez les réponses aux questions techniques, contactez notre support ou consultez nos
          engagements de confidentialité et mentions légales.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[270px_1fr] lg:items-start">
        {/* Navigation par onglets : horizontale défilable sur mobile, latérale sur desktop */}
        <aside
          aria-label="Sections d'aide et informations légales"
          className="rounded-2xl border border-border-subtle bg-paper p-2 lg:sticky lg:top-24 dark:border-[#27272A] dark:bg-[#141416]"
        >
          <nav className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {ONGLETS.map((onglet) => {
              const actif = activeTab === onglet.id;
              return (
                <button
                  key={onglet.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'aide', tab: onglet.id })}
                  aria-current={actif ? 'page' : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-colors lg:w-full lg:gap-3 lg:py-3 ${
                    actif
                      ? 'bg-ink text-paper'
                      : 'text-ink/80 hover:bg-surface hover:text-ink dark:hover:bg-[#09090B]'
                  }`}
                >
                  <IconeOnglet
                    id={onglet.id}
                    className={`size-4 shrink-0 ${actif ? 'text-accent' : 'text-ink/55'}`}
                  />
                  <span className="flex flex-col leading-tight">
                    <span className="whitespace-nowrap text-xs font-semibold">
                      {onglet.libelle}
                    </span>
                    <span
                      className={`mt-0.5 hidden text-[11px] lg:block ${
                        actif ? 'text-paper/70' : 'text-ink/50'
                      }`}
                    >
                      {onglet.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Contenu de l'onglet actif */}
        <section className="rounded-2xl border border-border-subtle bg-paper p-6 sm:p-8 dark:border-[#27272A] dark:bg-[#141416]">
          {/* ---------------- ONGLET 1 : CENTRE D'AIDE & FAQ ---------------- */}
          {activeTab === 'faq' && (
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">Centre d&apos;aide &amp; FAQ</h2>
              <p className="mt-1 text-sm text-ink/65">
                L&apos;essentiel pour utiliser l&apos;explorateur 3D, gérer vos devis et administrer
                le catalogue.
              </p>

              <div className="mt-6 space-y-3">
                {QUESTIONS_FAQ.map((item, idx) => {
                  const ouvert = faqOuverteId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-xl border transition-colors ${
                        ouvert
                          ? 'border-accent bg-accent/5'
                          : 'border-border-subtle bg-surface/50 dark:border-[#27272A] dark:bg-[#09090B]/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setFaqOuverteId((id) => (id === item.id ? null : item.id))}
                        aria-expanded={ouvert}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left"
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-xs font-bold text-accent">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-sm font-semibold text-ink">{item.question}</span>
                        </span>
                        <ChevronDown
                          className={`size-4 shrink-0 text-ink/55 transition-transform ${
                            ouvert ? 'rotate-180 text-accent' : ''
                          }`}
                          aria-hidden
                        />
                      </button>

                      {ouvert && (
                        <div className="border-t border-border-subtle/70 px-4 py-3.5 text-sm leading-relaxed text-ink/80 dark:border-[#27272A]">
                          {item.reponse}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface p-4 dark:border-[#27272A] dark:bg-[#09090B]">
                <p className="text-xs text-ink/75">
                  Vous ne trouvez pas la réponse à votre question ?
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'aide', tab: 'contact' })}
                  className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
                >
                  Contacter le support →
                </button>
              </div>
            </div>
          )}

          {/* ---------------- ONGLET 2 : NOUS CONTACTER ---------------- */}
          {activeTab === 'contact' && (
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink">Nous contacter</h2>
              <p className="mt-1 text-sm text-ink/65">
                Une question technique, un suivi de devis ou une demande liée à vos données ?
              </p>

              {/* Coordonnées officielles */}
              <div className="mt-6 grid gap-4 rounded-xl border border-border-subtle bg-surface p-4 sm:grid-cols-2 dark:border-[#27272A] dark:bg-[#09090B]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">
                    Adresse officielle du support
                  </p>
                  <a
                    href="mailto:support@3dweapons.cm"
                    className="mt-1 inline-block font-mono text-sm font-bold text-accent hover:underline"
                  >
                    support@3dweapons.cm
                  </a>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">
                    Cellule technique
                  </p>
                  <p className="mt-1 text-xs text-ink/80">
                    ENSPD · Groupe 207 — Douala, Cameroun
                  </p>
                  <p className="text-xs text-ink/55">Lun – Ven · 08h00 à 17h30 (WAT)</p>
                </div>
              </div>

              {/* Mention confidentialité des échanges */}
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden />
                <p>
                  <strong>Confidentialité des échanges :</strong> par mesure de sécurité, veuillez ne
                  pas transmettre de documents confidentiels, pièces d&apos;identité ou justificatifs
                  d&apos;habilitation non demandés via ce formulaire.
                </p>
              </div>

              {/* Formulaire de contact */}
              <form onSubmit={envoyerMessage} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                    Nom complet *
                    <input
                      type="text"
                      required
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Ex. Jean-Marc Mbarga"
                      className={classeChamp}
                    />
                  </label>

                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                    Adresse e-mail *
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nom@domaine.cm"
                      className={classeChamp}
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                  Objet *
                  <select
                    value={objet}
                    onChange={(e) => setObjet(e.target.value as ObjetContact)}
                    className={classeChamp}
                  >
                    <option value="Assistance technique">Assistance technique</option>
                    <option value="Question devis">Question devis</option>
                    <option value="Protection des données">Protection des données</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-ink/70">
                  Message *
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Décrivez votre besoin ou votre question…"
                    className={classeChamp}
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-dark sm:w-auto"
                >
                  <Send className="size-4" aria-hidden />
                  Envoyer le message
                </button>
              </form>
            </div>
          )}

          {/* ---------------- ONGLET 3 : POLITIQUE DE CONFIDENTIALITÉ ---------------- */}
          {activeTab === 'confidentialite' && (
            <article className="space-y-6 text-sm leading-relaxed text-ink/85">
              <div className="border-b border-border-subtle pb-4 dark:border-[#27272A]">
                <h2 className="font-serif text-2xl font-bold text-ink">
                  Politique de confidentialité
                </h2>
                <p className="mt-1 text-xs text-ink/55">
                  Conformité réglementaire Cameroun · Dernière mise à jour :{' '}
                  <strong className="text-ink">08 décembre 2026</strong>
                </p>
              </div>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">1. Données collectées</h3>
                <p className="mt-2">
                  Dans le cadre de l&apos;utilisation de la plateforme <strong>3D Weapons</strong>,
                  nous collectons uniquement les informations strictement nécessaires : nom complet,
                  adresse e-mail, profil utilisateur (Acheteur agréé ou Armurier professionnel),
                  numéro de licence / d&apos;habilitation, historique des devis générés et préférences
                  d&apos;affichage locales (mode Jour/Nuit, panier).
                </p>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  2. Finalités du traitement
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Authentification sécurisée et gestion des habilitations d&apos;accès (RBAC).</li>
                  <li>Consultation du catalogue 3D et gestion des fiches techniques par les armuriers.</li>
                  <li>Émission, traçabilité et export PDF des devis commerciaux estimatifs.</li>
                  <li>Traitement des demandes d&apos;assistance envoyées au support.</li>
                </ul>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  3. Droits des personnes concernées (Réglementation camerounaise)
                </h3>
                <p className="mt-2">
                  Conformément à la réglementation en vigueur en République du Cameroun en matière de
                  protection des données à caractère personnel et de communications électroniques
                  (notamment la Loi n° 2010/012 relative à la cybersécurité et à la cybercriminalité),
                  chaque utilisateur dispose des droits suivants :
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    <strong>Droit à l&apos;information :</strong> connaître l&apos;origine, la
                    finalité et la durée de conservation de vos données.
                  </li>
                  <li>
                    <strong>Droit d&apos;accès :</strong> obtenir la communication des données
                    personnelles détenues sur votre compte.
                  </li>
                  <li>
                    <strong>Droit de rectification :</strong> demander la mise à jour ou la
                    correction de toute information inexacte (nom, licence, coordonnées).
                  </li>
                  <li>
                    <strong>Droit à l&apos;effacement :</strong> solliciter la suppression de votre
                    compte et des données associées, sous réserve des obligations légales de
                    conservation.
                  </li>
                  <li>
                    <strong>Droit d&apos;opposition :</strong> vous opposer, pour motif légitime, au
                    traitement de vos données personnelles.
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  4. Sécurité des informations
                </h3>
                <p className="mt-2">
                  Les échanges sont chiffrés en transit (HTTPS/TLS). Les données sont hébergées sur
                  PostgreSQL (Supabase) avec isolation stricte par{' '}
                  <strong>Row Level Security (RLS)</strong> : chaque acheteur n&apos;accède qu&apos;à
                  son propre profil et à ses propres devis, tandis que les droits d&apos;écriture sur
                  le catalogue et les modèles 3D sont réservés aux armuriers habilités.
                </p>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  5. Modification de la politique
                </h3>
                <p className="mt-2">
                  La présente politique peut être mise à jour à tout moment afin de refléter les
                  évolutions techniques ou réglementaires. La date de dernière mise à jour figurant en
                  tête de document fait foi.
                </p>
              </section>

              <section className="rounded-xl border border-border-subtle bg-surface p-4 dark:border-[#27272A] dark:bg-[#09090B]">
                <h3 className="font-serif text-base font-bold text-ink">
                  6. Exercer vos droits &amp; Contact
                </h3>
                <p className="mt-1 text-xs text-ink/75">
                  Pour toute demande relative à vos données personnelles, écrivez à{' '}
                  <a
                    href="mailto:support@3dweapons.cm"
                    className="font-mono font-semibold text-accent hover:underline"
                  >
                    support@3dweapons.cm
                  </a>{' '}
                  ou utilisez l&apos;onglet{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'aide', tab: 'contact' })}
                    className="font-semibold text-ink underline underline-offset-4 hover:text-accent"
                  >
                    Nous contacter
                  </button>
                  .
                </p>
              </section>
            </article>
          )}

          {/* ---------------- ONGLET 4 : MENTIONS LÉGALES & CGU ---------------- */}
          {activeTab === 'mentions' && (
            <article className="space-y-6 text-sm leading-relaxed text-ink/85">
              <div className="border-b border-border-subtle pb-4 dark:border-[#27272A]">
                <h2 className="font-serif text-2xl font-bold text-ink">
                  Mentions légales &amp; Conditions Générales d&apos;Utilisation (CGU)
                </h2>
                <p className="mt-1 text-xs text-ink/55">
                  Plateforme académique 3D Weapons · ENSPD Groupe 207
                </p>
              </div>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  1. Éditeur de la plateforme
                </h3>
                <p className="mt-2">
                  La plateforme <strong>3D Weapons</strong> est un projet académique d&apos;ingénierie
                  logicielle conçu et développé par le <strong>Groupe 207</strong> de l&apos;
                  <strong>
                    École Nationale Supérieure Polytechnique de Douala (ENSPD) — Niveau 4 Génie
                    Logiciel
                  </strong>
                  .
                </p>
                <p className="mt-2 text-xs text-ink/65">
                  Contact éditorial et technique :{' '}
                  <span className="font-mono font-semibold text-accent">support@3dweapons.cm</span>
                </p>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  2. Objet &amp; Rôles utilisateurs
                </h3>
                <p className="mt-2">
                  L&apos;application permet la visualisation interactive 3D de matériels d&apos;armement
                  et de leurs composants, l&apos;administration du catalogue par des armuriers
                  habilités et la composition de devis estimatifs.
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    <strong>Acheteur agréé :</strong> consultation du catalogue, inspection 3D,
                    gestion du panier et génération de devis avec numéro de licence.
                  </li>
                  <li>
                    <strong>Armurier professionnel :</strong> administration complète du catalogue
                    (ajout, édition, import de modèles <code>.glb</code>, gestion des statuts).
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  3. Règles d&apos;usage des devis estimatifs
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    Tout devis généré sur 3D Weapons a une <strong>valeur strictement estimative</strong>{' '}
                    et une durée de validité indicative de <strong>30 jours</strong> à compter de sa
                    date d&apos;émission.
                  </li>
                  <li>
                    Aucune transaction financière ni cession réelle d&apos;armement n&apos;est
                    réalisée directement sur la plateforme.
                  </li>
                  <li>
                    Les articles portant la mention <strong>« Sur devis »</strong> font l&apos;objet
                    d&apos;une étude technique dédiée et d&apos;une vérification réglementaire
                    d&apos;habilitation préalable.
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="font-serif text-lg font-bold text-ink">
                  4. Propriété intellectuelle
                </h3>
                <p className="mt-2">
                  L&apos;architecture logicielle, l&apos;identité visuelle « 3D weapons », les
                  interfaces et les documents générés sont la propriété intellectuelle du projet
                  académique ENSPD Groupe 207. Toute reproduction non autorisée hors cadre pédagogique
                  est interdite.
                </p>
              </section>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
