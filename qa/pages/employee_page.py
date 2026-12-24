from selenium.webdriver.common.by import By
from .base_page import BasePage

TABLE = "employee-table"


class EmployeePage(BasePage):
    def open_admin_employees(self):
        self.open("/admin/employees")

    def add_employee(self, name, email, designation, password):
        self.click_test_id("employee-add-button")
        self.by_test_id("employee-name-input").send_keys(name)
        self.by_test_id("employee-email-input").send_keys(email)
        self.by_test_id("employee-designation-input").send_keys(designation)
        self.wait.until(lambda _: len(self._department_options()) > 1)
        self._department_options()[1].click()
        self.by_test_id("employee-username-input").send_keys(email.split("@")[0])
        self.by_test_id("employee-password-input").send_keys(password)
        self._save()
        self.row(TABLE, name)

    def edit_designation(self, name, designation):
        self.row_action(TABLE, name, "Edit")
        field = self.by_test_id("employee-designation-input")
        field.clear()
        field.send_keys(designation)
        self._save()
        assert designation in self.row(TABLE, name).text

    def delete_employee(self, name):
        self.row_action(TABLE, name, "Delete")
        self.confirm(mentioning=name)
        self.row_gone(TABLE, name)

    def _department_options(self):
        return self.by_test_id("employee-department-select").find_elements(By.TAG_NAME, "option")

    def _save(self):
        self.click_test_id("employee-save-button")
        self.dialog_closed()
