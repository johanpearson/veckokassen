-- What the week may cost. Saved with the other choices, so the next week starts with the same.
alter table public.week_plans
  drop constraint only_known_choices,
  add constraint only_known_choices check (
    jsonb_typeof(preferences) = 'object'
    and preferences - '{adults,children,dinners,lunchboxes,fisk,vego,kyckling,nöt,fläsk,snabb,enkel,långkok,matlåda,priceLevel,budget}'::text[] = '{}'
  ),
  add constraint known_price_level check (coalesce(preferences -> 'priceLevel', '"any"') in ('"budget"', '"cheapest"', '"any"')),
  -- In whole kronor. Kept when the household chooses something else than a budget, to be there if it changes back.
  add constraint budget_from_1_to_99999 check (
    case jsonb_typeof(coalesce(preferences -> 'budget', '1'))
      when 'number' then coalesce(preferences -> 'budget', '1')::numeric between 1 and 99999 and coalesce(preferences -> 'budget', '1')::numeric % 1 = 0
      else false
    end
  );
