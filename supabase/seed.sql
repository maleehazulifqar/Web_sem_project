-- Sample menu so the storefront is not empty. Replace the images and prices with your own.
insert into public.pastries (name, category, price, image, in_stock, best_seller, description) values
  ('Chocolate Chip Cookie', 'Cookies',  250, 'https://placehold.co/600x600/FDA2AC/2B1B1D?text=Cookie',   true,  true,  'Crisp edges, soft middle, loaded with chocolate.'),
  ('Double Choc Brownie',   'Brownies', 350, 'https://placehold.co/600x600/2B1B1D/FFF9F5?text=Brownie',  true,  true,  'Dense, fudgy and rich. Best served warm.'),
  ('Glazed Donut',          'Donuts',   180, 'https://placehold.co/600x600/FDA2AC/CB0E31?text=Donut',    true,  false, 'Light and airy with a sweet glaze.'),
  ('Oreo Donut',            'Donuts',   220, 'https://placehold.co/600x600/2B1B1D/FFFFFF?text=Oreo',     false, false, 'Crushed Oreo on a fluffy donut.'),
  ('Red Velvet Cupcake',    'Cupcakes', 300, 'https://placehold.co/600x600/CB0E31/FFFFFF?text=Cupcake', true,  true,  'Cream cheese frosting on a classic red velvet base.'),
  ('Strawberry Croissant',  'Pastries', 320, 'https://placehold.co/600x600/BAD62C/232B05?text=Croissant', true,  false, 'Buttery layers filled with strawberry jam.'),
  ('Vanilla Birthday Cake', 'Cakes',   2500, 'https://placehold.co/600x600/FFF9F5/CB0E31?text=Cake',     true,  true,  'Vanilla sponge with buttercream. Customize it below.');
