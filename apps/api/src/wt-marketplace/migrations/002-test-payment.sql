CREATE TABLE wt_test_payment (
  task_id uuid PRIMARY KEY REFERENCES wt_market_task(id) ON DELETE RESTRICT,
  mode text NOT NULL DEFAULT 'simulation' CHECK (mode='simulation'),
  currency text NOT NULL DEFAULT 'sek' CHECK (currency='sek'),
  worker_ore integer NOT NULL CHECK (worker_ore BETWEEN 10000 AND 2000000),
  fee_bps integer NOT NULL CHECK (fee_bps BETWEEN 0 AND 10000),
  platform_fee_ore integer NOT NULL CHECK (platform_fee_ore >= 0),
  customer_total_ore integer NOT NULL CHECK (customer_total_ore=worker_ore+platform_fee_ore),
  status text NOT NULL DEFAULT 'quoted' CHECK (status IN ('quoted','authorized','captured','cancelled','refunded','payout_simulated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (platform_fee_ore=round(worker_ore::numeric*fee_bps/10000)::integer)
);
CREATE TABLE wt_test_payment_event (
  task_id uuid NOT NULL REFERENCES wt_test_payment(task_id) ON DELETE RESTRICT,
  request_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('quote','authorize','capture','cancel','refund','simulate_payout')),
  resulting_status text NOT NULL CHECK (resulting_status IN ('quoted','authorized','captured','cancelled','refunded','payout_simulated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(task_id,request_id),
  UNIQUE(task_id,action)
);
