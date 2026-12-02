-- Una sola voce di canone per regola e per mese: la generazione automatica è idempotente.
create unique index income_items_retainer_month_uniq on income_items (retainer_id, month) where retainer_id is not null;
