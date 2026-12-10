-- Un membre peut lire sa propre organisation (et seulement la sienne).
-- Sans cette règle, l'app ne lit pas `plan` et traite tout le monde en « lite ».
-- Lecture seule : aucune règle d'écriture n'est ajoutée.

create policy "organizations_member_read" on organizations
  for select to authenticated
  using (id in (select org_id from profiles where id = auth.uid()));
