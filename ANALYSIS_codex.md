# Platform Readiness Notes

## État actuel

- **Paiements premium** : Stripe est bien configuré pour vendre des packs (`server/src/routes/checkout.ts`), le webhook confirme la transaction et peut activer un upsell, mais la page `Upsell` actuelle se contente d’appeler `ads.upgradePremium` sans passer par Stripe (`pages/Upsell.tsx`, `services/apiService.ts`, `server/src/routes/ads.ts`). Il faut rediriger la campagne premium via `checkout.upsell` pour que les sessions Stripe soient la source de vérité.
- **Templates & génération** : l’interface admin permet de gérer les templates, les routes `/templates` et `buildNewsletterHtml` appliquent l’HTML actif et tombent sur un rendu par défaut si aucun template n’est actif (`pages/Admin.tsx`, `server/src/routes/templates.ts`, `server/src/services/newsletterService.ts`). La génération exportable est couverte.
- **Cron & jobs newsletter** : `startNewsletterCron` lance `generatePendingNewsletters()` toutes les heures et crée un job par département actif, en alimentant BullMQ si Redis est configuré (`server/src/index.ts`, `server/src/jobs/cron.ts`, `server/src/jobs/newsletterScheduler.ts`, `server/src/queues/newsletterQueue.ts`). L’envoi s’effectue via une chaîne d’adaptateurs SendGrid/SMTP/Export (`server/src/services/emailService.ts`).
- **Suivi & métriques** : les routes `GET /newsletters/jobs` et `/analytics/newsletter/:jobId` couplées à l’Admin fournissent la liste des jobs et les KPIs (ouvertures, clics, taux) avec statut et dates (`server/src/routes/newsletters.ts`, `server/src/routes/analytics.ts`, `pages/Admin.tsx`).
- **Livraison finale** : `sendNewsletterToSubscribers` boucle sur les abonnés actifs, injette tracking pixels, logs et met à jour le statut du job (`server/src/services/emailService.ts`).
- **Page dédiée/metrics payantes** : les endpoints existants fournissent déjà le HTML par job avec cache, ce qu’il faut maintenant exposer côté client via un accès premium (paywall) réutilisant les mêmes données mais avec contrôle d’accès et un paiement associé si nécessaire.

## Actions recommandées

1. **Faire passer l’upsell premium par Stripe** : intégrer `checkout.upsell` dans l’expérience client plutôt que d’updater l’annonce en local, stocker `metadata.upsell = "premium"` et bloquer l’affichage “premium” tant que le webhook n’a pas validé `checkout.session.completed`.
2. **Améliorer l’éditeur de templates** : afficher les variables disponibles et proposer une prévisualisation valide pour éviter les erreurs JSON lors de l’ajout d’un template.
3. **Vérifier cron/Redis** : confirmer que `REDIS_URL` est défini en production et ajouter un monitoring ou healthcheck autour de `generatePendingNewsletters` pour garantir qu’un job est créé par département.
4. **Ouverture d’une page métriques payante** : construire un endpoint client (version “premium”) qui expose `GET /newsletters/jobs/:id/html` et `/analytics/newsletter/:jobId`, en bloquant l’accès derrière un passage Stripe ou un crédit afin de générer du revenus supplémentaires.

## Prochaines étapes

- Tester localement la génération de jobs (`server/test-cron-simulation.ts`), vérifier les logs BullMQ et la sortie HTML.
- Valider le flux Stripe complet (pack + upsell) avec `npm run dev` dans `server`, puis confirmer que les crédits/ad-premium s’actualisent via le webhook.
- Ajouter des contrôles côté client pour rendre évident quand un template est actif et quand un job est prêt (statuses, messages, liens d’export).
