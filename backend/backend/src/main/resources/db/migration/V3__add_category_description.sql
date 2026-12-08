ALTER TABLE categories
    ADD COLUMN description VARCHAR(200);

UPDATE categories SET description = CASE categoryname
    WHEN 'Food' THEN 'Groceries, dining out, and snacks'
    WHEN 'Rent' THEN 'House rent and maintenance'
    WHEN 'Travel' THEN 'Fuel, transit, cabs, and trips'
    WHEN 'Bills' THEN 'Utilities, internet, and subscriptions'
    WHEN 'Shopping' THEN 'Clothing, electronics, and household items'
    WHEN 'Health' THEN 'Medical, pharmacy, and fitness'
    WHEN 'Other' THEN 'Miscellaneous expenses'
END;