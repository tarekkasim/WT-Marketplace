import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261218223000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`CREATE TABLE "wt_test_task" (
      "id" text PRIMARY KEY, "title" text NOT NULL, "category" text NOT NULL,
      "city" text NOT NULL, "amount" integer NOT NULL CHECK ("amount" BETWEEN 100 AND 20000),
      "description" text NOT NULL, "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now(), "deleted_at" timestamptz
    );`)
    this.addSql(`INSERT INTO "wt_test_task" (id,title,category,city,amount,description)
      VALUES ('wt_demo_1', 'Hämta och leverera ett skrivbord', 'Transport', 'Uppsala', 450, 'Hämta ett mindre skrivbord och leverera inom Uppsala. Två personer kan behövas.'),
('wt_demo_2', 'Hjälp att bära flyttkartonger', 'Flytthjälp', 'Stockholm', 750, 'Bär cirka 15 kartonger mellan en lägenhet och en skåpbil.'),
('wt_demo_3', 'Montera en bokhylla', 'Montering', 'Uppsala', 600, 'Montera en fristående bokhylla enligt medföljande instruktion.'),
('wt_demo_4', 'Klippa gräs och rensa rabatter', 'Trädgård', 'Västerås', 500, 'Hjälp med gräsklippning och enklare ogräsrensning i en mindre trädgård.'),
('wt_demo_5', 'Städning av förråd', 'Städning', 'Stockholm', 400, 'Sopa och torka av hyllor i ett tomt förråd.');`)
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE "wt_test_task";')
  }
}
