-- ZEUS DIGITAL : installation initiale, uniquement dans un projet Supabase vierge.
-- Ne contient aucun secret, utilisateur, administrateur ni vrai paiement.
-- Opération atomique ; refuse de modifier une base qui contient déjà le schéma.
DO $ZEUS_INIT$
BEGIN
  IF to_regnamespace('zeus') IS NOT NULL OR to_regnamespace('drizzle') IS NOT NULL THEN
    RAISE EXCEPTION 'Un schéma zeus ou drizzle existe déjà. Installation interrompue, aucune donnée modifiée.';
  END IF;
  EXECUTE $ZEUS_DDL$CREATE SCHEMA "zeus";$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"action" text NOT NULL,
	"target" text,
	"details" text,
	"created_at" timestamp with time zone NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."audit_logs" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"icon" text DEFAULT 'Sparkles' NOT NULL,
	"image" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."categories" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."contact_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"subject" text NOT NULL,
	"message" text NOT NULL,
	"status" text DEFAULT 'NEW' NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."contact_messages" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."download_accesses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"product_id" text NOT NULL,
	"order_item_id" text NOT NULL,
	"downloads_used" integer DEFAULT 0 NOT NULL,
	"download_limit" integer DEFAULT 5 NOT NULL,
	"expires_at" timestamp with time zone,
	"last_download_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "download_accesses_order_item_id_unique" UNIQUE("order_item_id")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."download_accesses" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."newsletter_subscribers" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "newsletter_subscribers_email_unique" UNIQUE("email")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."newsletter_subscribers" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."order_items" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"product_id" text NOT NULL,
	"product_name" text NOT NULL,
	"product_slug" text NOT NULL,
	"product_image" text,
	"unit_price" integer NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"line_total" integer NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."order_items" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."orders" (
	"id" text PRIMARY KEY NOT NULL,
	"order_number" text NOT NULL,
	"user_id" text NOT NULL,
	"status" text DEFAULT 'PENDING_PAYMENT' NOT NULL,
	"subtotal" integer NOT NULL,
	"discount_amount" integer DEFAULT 0 NOT NULL,
	"total" integer NOT NULL,
	"currency" text DEFAULT 'XOF' NOT NULL,
	"coupon_code" text,
	"customer_name" text NOT NULL,
	"customer_email" text NOT NULL,
	"customer_phone" text NOT NULL,
	"customer_country" text NOT NULL,
	"notes" text,
	"payment_method" text,
	"payment_provider" text,
	"is_test" boolean DEFAULT false NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."orders" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."password_reset_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "password_reset_tokens_token_hash_unique" UNIQUE("token_hash")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."password_reset_tokens" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."payments" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"provider" text NOT NULL,
	"method" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text DEFAULT 'XOF' NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"provider_ref" text,
	"external_id" text,
	"raw_payload" text,
	"note" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "payments_provider_ref_unique" UNIQUE("provider_ref")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."payments" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."products" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"short_description" text NOT NULL,
	"description" text NOT NULL,
	"features" text DEFAULT '[]' NOT NULL,
	"price" integer NOT NULL,
	"compare_at_price" integer,
	"image" text NOT NULL,
	"gallery" text DEFAULT '[]' NOT NULL,
	"category_id" text NOT NULL,
	"file_key" text,
	"file_name" text,
	"file_size" integer,
	"file_mime" text,
	"download_limit" integer DEFAULT 5 NOT NULL,
	"max_quantity" integer DEFAULT 1 NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_new" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sales_count" integer DEFAULT 0 NOT NULL,
	"rating_avg" real DEFAULT 0 NOT NULL,
	"rating_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."products" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."promotions" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"description" text NOT NULL,
	"discount_type" text DEFAULT 'PERCENT' NOT NULL,
	"discount_value" integer NOT NULL,
	"min_order_amount" integer DEFAULT 0 NOT NULL,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "promotions_code_unique" UNIQUE("code")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."promotions" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."rate_limits" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"user_id" text NOT NULL,
	"rating" integer NOT NULL,
	"title" text,
	"comment" text NOT NULL,
	"is_verified_purchase" boolean DEFAULT false NOT NULL,
	"is_approved" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."reviews" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"user_agent" text,
	"ip_address" text,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."sessions" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."settings" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE TABLE "zeus"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"phone" text,
	"country" text,
	"city" text,
	"role" text DEFAULT 'CUSTOMER' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."users" ENABLE ROW LEVEL SECURITY;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."download_accesses" ADD CONSTRAINT "download_accesses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "zeus"."users"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."download_accesses" ADD CONSTRAINT "download_accesses_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "zeus"."products"("id") ON DELETE no action ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."download_accesses" ADD CONSTRAINT "download_accesses_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "zeus"."order_items"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "zeus"."orders"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "zeus"."products"("id") ON DELETE no action ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "zeus"."users"("id") ON DELETE no action ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "zeus"."users"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "zeus"."orders"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "zeus"."categories"("id") ON DELETE no action ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "zeus"."products"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "zeus"."users"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$ALTER TABLE "zeus"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "zeus"."users"("id") ON DELETE cascade ON UPDATE no action;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "audit_actor_idx" ON "zeus"."audit_logs" USING btree ("actor_id","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "categories_sort_idx" ON "zeus"."categories" USING btree ("sort_order");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "messages_status_idx" ON "zeus"."contact_messages" USING btree ("status","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "downloads_user_idx" ON "zeus"."download_accesses" USING btree ("user_id","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "order_items_order_idx" ON "zeus"."order_items" USING btree ("order_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "order_items_product_idx" ON "zeus"."order_items" USING btree ("product_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "orders_user_created_idx" ON "zeus"."orders" USING btree ("user_id","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "orders_status_idx" ON "zeus"."orders" USING btree ("status","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "reset_user_idx" ON "zeus"."password_reset_tokens" USING btree ("user_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "payments_order_idx" ON "zeus"."payments" USING btree ("order_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "payments_status_idx" ON "zeus"."payments" USING btree ("status");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "products_category_idx" ON "zeus"."products" USING btree ("category_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "products_active_created_idx" ON "zeus"."products" USING btree ("is_active","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "products_sales_idx" ON "zeus"."products" USING btree ("sales_count");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "promotions_active_idx" ON "zeus"."promotions" USING btree ("is_active");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE UNIQUE INDEX "reviews_product_user_idx" ON "zeus"."reviews" USING btree ("product_id","user_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "reviews_product_idx" ON "zeus"."reviews" USING btree ("product_id","created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "sessions_user_idx" ON "zeus"."sessions" USING btree ("user_id");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "sessions_expiry_idx" ON "zeus"."sessions" USING btree ("expires_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "users_role_idx" ON "zeus"."users" USING btree ("role");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$CREATE INDEX "users_created_idx" ON "zeus"."users" USING btree ("created_at");$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$-- Le schéma d'application n'est pas exposé à l'API publique de Supabase.
REVOKE ALL ON SCHEMA "zeus" FROM PUBLIC;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$REVOKE ALL ON ALL TABLES IN SCHEMA "zeus" FROM PUBLIC;$ZEUS_DDL$;
  EXECUTE $ZEUS_DDL$DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA "zeus" FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA "zeus" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA "zeus" FROM authenticated;
    REVOKE ALL ON ALL TABLES IN SCHEMA "zeus" FROM authenticated;
  END IF;
END $$;$ZEUS_DDL$;
  CREATE SCHEMA "drizzle";
  CREATE TABLE "drizzle"."__drizzle_migrations" (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint);
  INSERT INTO "drizzle"."__drizzle_migrations" (hash, created_at) VALUES ('fcee955e0084f35548802074a85a94cbf6a41c6e1aceca6c453bc17970312650', 1796252729360);
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'E-books', 'ebooks', 'Des guides pour apprendre à votre rythme.', 'BookOpen', 1, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Formations numériques', 'formations-numeriques', 'Développez de nouvelles compétences.', 'GraduationCap', 2, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Templates et modèles', 'templates-modeles', 'Des modèles prêts à personnaliser.', 'LayoutTemplate', 3, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Graphisme et affiches', 'graphisme-affiches', 'Donnez vie à vos idées créatives.', 'Palette', 4, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Outils numériques', 'outils-numeriques', 'Des outils pour gagner du temps.', 'WandSparkles', 5, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Applications et logiciels', 'applications-logiciels', 'La technologie au service de vos projets.', 'AppWindow', 6, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Packs numériques', 'packs-numeriques', 'Tout ce qu''il vous faut, en un pack.', 'Package', 7, now(), now());
  INSERT INTO "zeus"."categories" (id, name, slug, description, icon, sort_order, created_at, updated_at) VALUES (gen_random_uuid()::text, 'Autres produits', 'autres-produits', 'Découvrez encore plus de ressources.', 'Shapes', 8, now(), now());
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Pack créateur de contenu', 'pack-createur-de-contenu', 'Tout pour créer du contenu qui se démarque.', 'Donnez une nouvelle dimension à votre présence en ligne avec ce pack pensé pour les créateurs. Une sélection de ressources numériques pour imaginer, organiser et partager vos idées avec style.

Fiche de démonstration : remplacez ce contenu et ajoutez votre propre fichier depuis l’administration avant toute mise en vente.', '["Ressources numériques à personnaliser","Adapté aux créateurs et entrepreneurs","Utilisable sur ordinateur et mobile","Accès après paiement confirmé"]', 6500, 8500, '/images/product-design.jpg', c.id, true, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'packs-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Le guide du business digital', 'guide-business-digital', 'Les clés pour lancer votre activité en ligne.', 'Un guide pratique pour poser les bases de votre projet digital, identifier votre audience et construire une stratégie à votre image.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Guide au format numérique","Conseils pratiques et accessibles","Pour débutants et entrepreneurs","Lecture sur tous vos appareils"]', 3500, 5000, '/images/product-business.jpg', c.id, true, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'ebooks';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Templates Instagram Premium', 'templates-instagram-premium', 'Une identité visuelle qui attire le regard.', 'Simplifiez votre création de contenu avec une collection de modèles modernes pour vos publications et stories. Personnalisez-les aux couleurs de votre marque.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Modèles de publications et stories","Designs modernes et personnalisables","Pour créateurs et petites entreprises","Ressources numériques"]', 4500, 6000, '/images/product-social.jpg', c.id, true, true, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'templates-modeles';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Maîtriser le marketing digital', 'maitriser-marketing-digital', 'Développez votre visibilité et votre audience.', 'Explorez les fondamentaux du marketing digital et construisez une présence en ligne cohérente grâce à une approche claire et progressive.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Apprentissage à votre rythme","Approche pratique","Pour entrepreneurs et créateurs","Ressources numériques"]', 9500, 12000, '/images/product-creative.jpg', c.id, true, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'formations-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Le kit de productivité', 'kit-de-productivite', 'Organisez vos projets avec simplicité.', 'Un ensemble d''outils pour clarifier vos priorités et avancer sereinement sur vos projets, jour après jour.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Outils d''organisation","Utilisation flexible","Pour projets personnels et professionnels","Format numérique"]', 5500, NULL, '/images/product-productivity.jpg', c.id, false, true, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'outils-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, '100 prompts IA essentiels', '100-prompts-ia-essentiels', 'Libérez votre créativité avec l''intelligence artificielle.', 'Découvrez des idées de prompts pour accélérer vos recherches, développer vos idées et créer des contenus plus facilement.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Prompts classés par thématique","Faciles à adapter","Pour créateurs et entrepreneurs","Guide numérique"]', 4000, 5500, '/images/product-ai.jpg', c.id, false, true, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'outils-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Pack identité de marque', 'pack-identite-de-marque', 'Construisez une marque mémorable.', 'Une base créative pour imaginer une identité visuelle cohérente et donner vie à votre marque.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Éléments graphiques personnalisables","Univers visuel moderne","Adapté aux projets créatifs","Fichiers numériques"]', 7500, 10000, '/images/product-creative.jpg', c.id, false, true, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'graphisme-affiches';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Lancer son business en ligne', 'lancer-business-en-ligne', 'Passez de l''idée à l''action, pas à pas.', 'Une introduction accessible pour transformer une idée en projet digital. Avancez à votre rythme avec une méthode structurée.

Produit de démonstration à remplacer par votre propre contenu avant la mise en vente.', '["Méthode étape par étape","Idéal pour débuter","Apprentissage flexible","Ressources numériques"]', 6000, NULL, '/images/product-business.jpg', c.id, false, true, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'formations-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Modèles de présentation pro', 'modeles-presentation-pro', 'Présentez vos idées avec impact.', 'Des modèles de présentation pour mettre vos projets en valeur. Produit de démonstration à personnaliser avant mise en vente.', '["Modèles personnalisables","Style professionnel","Pour tous vos projets"]', 5000, NULL, '/images/product-design.jpg', c.id, false, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'templates-modeles';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Affiches créatives', 'affiches-creatives', 'Des visuels pour donner vie à vos idées.', 'Une sélection d''affiches à personnaliser. Produit de démonstration à remplacer avant mise en vente.', '["Créations personnalisables","Format numérique","Pour vos communications"]', 3000, 4000, '/images/product-social.jpg', c.id, false, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'graphisme-affiches';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Boîte à outils entrepreneur', 'boite-outils-entrepreneur', 'Les essentiels pour avancer plus loin.', 'Des ressources pour accompagner votre projet entrepreneurial. Produit de démonstration à remplacer avant mise en vente.', '["Ressources complémentaires","Adapté aux entrepreneurs","Format numérique"]', 8500, NULL, '/images/product-productivity.jpg', c.id, false, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'packs-numeriques';
  INSERT INTO "zeus"."products" (id, name, slug, short_description, description, features, price, compare_at_price, image, category_id, is_featured, is_new, created_at, updated_at) SELECT gen_random_uuid()::text, 'Carnet d''idées digital', 'carnet-idees-digital', 'Capturez vos idées, où que vous soyez.', 'Un carnet numérique pour noter et développer vos idées. Produit de démonstration à remplacer avant mise en vente.', '["Format numérique","Facile à utiliser","Pour tous vos appareils"]', 2500, NULL, '/images/product-ai.jpg', c.id, false, false, now(), now() FROM "zeus"."categories" c WHERE c.slug = 'ebooks';
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('store_name', 'ZEUS DIGITAL', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('store_email', '', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('store_phone', '', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('store_location', 'Burkina Faso', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('instagram_url', '', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('facebook_url', '', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('whatsapp_url', '', now());
  INSERT INTO "zeus"."settings" (key, value, updated_at) VALUES ('catalog_demo', 'true', now());
  INSERT INTO "zeus"."promotions" (id, code, description, discount_type, discount_value, created_at, updated_at) VALUES (gen_random_uuid()::text, 'BIENVENUE10', '10 % de bienvenue sur votre commande', 'PERCENT', 10, now(), now());
END
$ZEUS_INIT$;
