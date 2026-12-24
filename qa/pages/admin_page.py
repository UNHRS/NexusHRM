from selenium.webdriver.common.by import By
from .base_page import BasePage


class AdminPage(BasePage):
    """Payroll, holidays, announcements, documents and the audit log."""

    def generate_payroll(self):
        self.open("/admin/payroll")
        self.click_test_id("payroll-generate")
        self.row("payroll-table", "Aasha Gurung")

    def add_holiday(self, name, day):
        self.open("/admin/holidays")
        self.click_test_id("holiday-add-button")
        self.by_test_id("holiday-name-input").send_keys(name)
        self.set_value("holiday-date-input", day)
        self.click_test_id("holiday-save-button")
        self.dialog_closed()
        self.row("holiday-table", name)

    def delete_holiday(self, name):
        self.row_action("holiday-table", name, "Delete")
        self.confirm()
        self.row_gone("holiday-table", name)

    def post_announcement(self, title, body):
        self.open("/admin/announcements")
        self.by_test_id("announcement-title-input").send_keys(title)
        self.by_test_id("announcement-body-input").send_keys(body)
        self.click_test_id("announcement-submit-button")
        self._announcement(title)

    def delete_announcement(self, title):
        self.open("/admin/announcements")
        self._announcement(title).find_element(By.CSS_SELECTOR, "button[aria-label^='Delete']").click()
        self.confirm()

    def upload_document(self, path):
        self.open("/documents")
        self.click_test_id("document-upload-button")
        self.by_test_id("document-file-input").send_keys(str(path))
        self.click_test_id("document-save-button")
        self.dialog_closed()
        self.row("documents-table", path.name)

    def delete_document(self, name):
        self.row("documents-table", name).find_element(By.CSS_SELECTOR, "button[aria-label^='Delete']").click()
        self.confirm()
        self.row_gone("documents-table", name)

    def assert_audited(self, text):
        self.open("/admin/audit-log")
        self.row("audit-table", text)

    def _announcement(self, title):
        return self.wait.until(lambda driver: driver.find_element(By.XPATH, f"//li[@data-testid='announcement-row'][contains(., '{title}')]"))
