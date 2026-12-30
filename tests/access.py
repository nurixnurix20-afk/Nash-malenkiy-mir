"""Enter the editor through the simulated purchase, as a new customer would."""
def purchase(page):
    page.locator('[data-buy]').first.click()
    page.click('#mockBuy')
    page.click('#closeOrder')
    assert not page.evaluate("window.Shop.locked")
