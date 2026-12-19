CREATE TABLE wt_market_task (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 70),
  description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 400),
  category text NOT NULL CHECK (category IN ('Transport','Flytthjälp','Montering','Trädgård','Städning','Övrigt')),
  city text NOT NULL CHECK (city IN ('Uppsala','Stockholm','Västerås')),
  amount integer NOT NULL CHECK (amount BETWEEN 100 AND 20000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','assigned','completed','cancelled')),
  assigned_application_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status IN ('assigned','completed')) = (assigned_application_id IS NOT NULL))
);
CREATE TABLE wt_market_application (
  id uuid PRIMARY KEY,
  task_id uuid NOT NULL REFERENCES wt_market_task(id),
  worker_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (task_id, worker_id),
  UNIQUE (task_id, id)
);
ALTER TABLE wt_market_task ADD CONSTRAINT wt_market_assignment_fk
  FOREIGN KEY (id, assigned_application_id) REFERENCES wt_market_application(task_id,id);
CREATE INDEX wt_market_task_owner_idx ON wt_market_task(owner_id,created_at DESC);
CREATE INDEX wt_market_task_status_idx ON wt_market_task(status,created_at DESC);
CREATE INDEX wt_market_application_worker_idx ON wt_market_application(worker_id,created_at DESC);