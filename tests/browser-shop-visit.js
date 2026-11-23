// Shops tab → "Walk in here" must start the world at the place the card names:
// an imported mall tile, a market/hub tile, or the district's own town centre.
async (page) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  const openShops = async (district) => {
    await page.reload();
    await page
      .getByRole("button", { name: "Begin your journey", exact: true })
      .waitFor({ state: "visible" });
    await page.waitForFunction(
      () => !document.querySelector(".home-actions button").disabled,
    );
    await page
      .getByRole("button", { name: "Begin your journey", exact: true })
      .click();
    await page
      .getByRole("button", {
        name: "Male avatar Easygoing. Ready to explore.",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("combobox", { name: "Starting district", exact: true })
      .selectOption(district);
    await page.getByRole("tab", { name: "Shops", exact: true }).click();
    await page.waitForSelector("#hub-panel-shops:not([hidden])");
    return page
      .locator("#hub-panel-shops")
      .innerText()
      .then((text) => text.replace(/\s+/g, " ").trim());
  };

  const visit = async (district, buttonName, screenshot) => {
    const directory = await openShops(district);
    await page.screenshot({ path: screenshot });
    await page
      .getByRole("button", { name: `Visit ${buttonName} in the world`, exact: true })
      .click();
    await page.waitForFunction(() => window.__KOW__?.snapshot().chunks >= 20, null, {
      timeout: 90000,
    });
    const state = await page.evaluate(() => ({
      area: window.__KOW__.diagnostics().area,
      region: window.__KOW__.diagnostics().region,
      locality: window.__KOW__.snapshot().locality,
    }));
    return { ...state, directory };
  };

  const kochiMall = await visit(
    "ernakulam",
    "LuLu Mall, Kochi",
    "output/playwright/shop-visit/kochi-mall.png",
  );
  const kochiMarket = await visit(
    "ernakulam",
    "Town Market",
    "output/playwright/shop-visit/kochi-market.png",
  );
  const kochiFallback = await visit(
    "ernakulam",
    "Karshaka Grocery",
    "output/playwright/shop-visit/kochi-fallback.png",
  );
  const thrissurStreet = await visit(
    "thrissur",
    "Town shopping street",
    "output/playwright/shop-visit/thrissur-street.png",
  );

  if (kochiMall.area !== "lulu-mall")
    throw new Error(`Kochi mall visit landed in ${kochiMall.area}, not lulu-mall`);
  if (kochiMarket.area !== "vyttila-hub")
    throw new Error(`Kochi market visit landed in ${kochiMarket.area}, not vyttila-hub`);
  if (kochiFallback.area !== "bus-ernakulam")
    throw new Error(
      `Kochi town-centre fallback landed in ${kochiFallback.area}, not bus-ernakulam`,
    );
  if (thrissurStreet.area !== "thrissur")
    throw new Error(
      `Thrissur shopping street landed in ${thrissurStreet.area}, not the town centre tile`,
    );

  if (!/LuLu Mall, Kochi/.test(kochiMall.directory))
    throw new Error("Kochi has no real mall entry");
  if (!/Arrive at LuLu Mall, Kochi/.test(kochiMall.directory))
    throw new Error("Kochi mall arrival label is missing");
  if (/Airport Feeder Bus Stop/.test(kochiMall.directory))
    throw new Error("Kochi fallback still points at the airport feeder stop");
  if (!/Arrive at Vyttila Mobility Hub/.test(kochiMarket.directory))
    throw new Error("Kochi market arrival label is missing");
  if (/Sea Breeze Mall|Central Mall|Nila Arcade/.test(thrissurStreet.directory))
    throw new Error("Thrissur still shows an invented mall name");
  if (!/Town shopping street/.test(thrissurStreet.directory))
    throw new Error("Thrissur has no town shopping street entry");
  if (!/Arrive at Vadakke chira bus hub · town centre/.test(thrissurStreet.directory))
    throw new Error("Thrissur arrival label is missing or wrong");
  if (errors.length) throw new Error(errors.join("\n"));

  return {
    kochiMall: { area: kochiMall.area, locality: kochiMall.locality },
    kochiMarket: { area: kochiMarket.area, locality: kochiMarket.locality },
    kochiFallback: { area: kochiFallback.area, locality: kochiFallback.locality },
    thrissurStreet: {
      area: thrissurStreet.area,
      locality: thrissurStreet.locality,
    },
    errors,
  };
}
