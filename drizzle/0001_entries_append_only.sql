CREATE FUNCTION entries_refuse_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'entries are append-only';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER entries_append_only BEFORE UPDATE ON entries
FOR EACH ROW EXECUTE FUNCTION entries_refuse_update();
