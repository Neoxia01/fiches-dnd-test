/* Configuration de la synchronisation en ligne (Supabase).
   Ces deux valeurs sont publiques par conception : la sécurité repose sur les règles d'accès
   (Row Level Security) de la base, qui ne laissent chaque compte lire et modifier que ses propres données.
   Laisser SUPABASE_URL vide pour désactiver la synchronisation (l'appli reste 100 % locale). */
"use strict";
const SUPABASE_URL = 'https://oatqmhlnmbjcgjhqtggv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_M31FHceMYcy3ZVk4K-yCEg_HLVGSCf6';
