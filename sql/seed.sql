INSERT INTO users (name, email, age)
VALUES
  ('Amina Bello', 'amina.bello@example.com', 26),
  ('Chinedu Okafor', 'chinedu.okafor@example.com', 31)
ON CONFLICT (email) DO NOTHING;
