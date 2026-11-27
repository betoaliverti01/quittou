ALTER TABLE public.categories DROP CONSTRAINT categories_strategic_group_check;
UPDATE public.categories SET strategic_group = 'Investimento' WHERE strategic_group = 'Futuro';
ALTER TABLE public.categories ADD CONSTRAINT categories_strategic_group_check CHECK (strategic_group = ANY (ARRAY['Necessidades','Desejos','Investimento','Sem grupo']));
CREATE OR REPLACE FUNCTION public.create_household(_name text DEFAULT 'Nosso espaço'::text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare hh uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select household_id into hh from household_members where user_id = auth.uid() and status = 'active' limit 1;
  if hh is not null then return hh; end if;
  insert into households (name, created_by) values (coalesce(nullif(_name,''),'Nosso espaço'), auth.uid()) returning id into hh;
  insert into household_members (household_id, user_id, role, status) values (hh, auth.uid(), 'owner', 'active');
  insert into categories (household_id, name, icon, tone, strategic_group, created_by) values
    (hh,'Moradia','House',2,'Necessidades',auth.uid()), (hh,'Alimentação','Utensils',4,'Necessidades',auth.uid()),
    (hh,'Contas','Receipt',1,'Necessidades',auth.uid()), (hh,'Saúde','HeartPulse',1,'Necessidades',auth.uid()),
    (hh,'Transporte','Car',2,'Necessidades',auth.uid()), (hh,'Cartões','CreditCard',3,'Desejos',auth.uid()),
    (hh,'Assinaturas','Repeat',5,'Desejos',auth.uid()), (hh,'Compras','ShoppingBag',1,'Desejos',auth.uid()),
    (hh,'Outros','Shapes',3,'Desejos',auth.uid()), (hh,'Empréstimos','HandCoins',0,'Investimento',auth.uid());
  return hh;
end $function$;