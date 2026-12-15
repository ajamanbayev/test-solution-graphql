ALTER TABLE "transactions"
  ALTER COLUMN "amount" TYPE NUMERIC(19, 2)
  USING ROUND("amount"::numeric, 2);

ALTER TABLE "accounts"
  ALTER COLUMN "currency" TYPE VARCHAR(3)
  USING btrim("currency");

ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "transactions_has_side" CHECK ("account_from" IS NOT NULL OR "account_to" IS NOT NULL),
  ADD CONSTRAINT "transactions_not_self" CHECK ("account_from" IS DISTINCT FROM "account_to");

CREATE UNIQUE INDEX "users_name_key" ON "users"("name");
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");
CREATE INDEX "transactions_account_from_idx" ON "transactions"("account_from");
CREATE INDEX "transactions_account_to_idx" ON "transactions"("account_to");
CREATE INDEX "transactions_parent_id_idx" ON "transactions"("parent_id");

SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM "users"));
SELECT setval(pg_get_serial_sequence('accounts', 'id'), (SELECT MAX(id) FROM "accounts"));
SELECT setval(pg_get_serial_sequence('transactions', 'id'), (SELECT MAX(id) FROM "transactions"));
