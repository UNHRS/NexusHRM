from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


class BasePage:
    def __init__(self, driver, base_url):
        self.driver = driver
        self.base_url = base_url
        self.wait = WebDriverWait(driver, 12)

    def open(self, path):
        self.driver.get(f"{self.base_url}{path}")

    def by_test_id(self, test_id):
        return self.wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]')))

    def click_test_id(self, test_id):
        self.wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))).click()

    def text_contains(self, text):
        return self.wait.until(EC.presence_of_element_located((By.XPATH, f"//*[contains(., '{text}')]")))

    def current_path_contains(self, path):
        self.wait.until(lambda driver: path in driver.current_url)

    def set_value(self, test_id, value):
        """Set a date or select value the way React expects, whatever the browser's locale."""
        element = self.by_test_id(test_id)
        self.driver.execute_script(
            "const prototype = arguments[0] instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;"
            "Object.getOwnPropertyDescriptor(prototype.prototype, 'value').set.call(arguments[0], arguments[1]);"
            "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
            "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
            element,
            value,
        )

    def row(self, table_id, text):
        """The table row containing the text, once it is on screen."""
        return self.wait.until(EC.visibility_of_element_located((By.XPATH, self._row_xpath(table_id, text))))

    def row_gone(self, table_id, text):
        self.wait.until(EC.invisibility_of_element_located((By.XPATH, self._row_xpath(table_id, text))))

    def row_action(self, table_id, text, action):
        """Pick an item from a row's actions menu."""
        self.row(table_id, text).find_element(By.CSS_SELECTOR, "button[aria-haspopup='menu']").click()
        self.wait.until(EC.element_to_be_clickable((By.XPATH, f"//*[@role='menuitem'][contains(., '{action}')]"))).click()

    def confirm(self, mentioning=""):
        """Accept a confirmation, once it is showing and names the right record."""
        self.wait.until(EC.text_to_be_present_in_element((By.CSS_SELECTOR, "[data-testid='confirm-dialog']"), mentioning))
        self.click_test_id("confirm-button")
        self.dialog_closed()

    def dialog_closed(self):
        self.wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog'], [role='alertdialog']")))

    @staticmethod
    def _row_xpath(table_id, text):
        return f"//table[@data-testid='{table_id}']/tbody/tr[contains(., '{text}')]"
