from datetime import date, timedelta
from .base_page import BasePage

APPROVALS = "leave-approvals-table"


class LeavePage(BasePage):
    def submit_leave(self, reason, days_ahead):
        self.open("/employee/leave")
        start = date.today() + timedelta(days=days_ahead)
        self.set_value("leave-start-input", start.isoformat())
        self.set_value("leave-end-input", (start + timedelta(days=1)).isoformat())
        self.by_test_id("leave-reason-input").send_keys(reason)
        self.click_test_id("leave-submit-button")
        self.assert_status(reason, "Pending")

    def assert_status(self, reason, status):
        if "/employee/leave" not in self.driver.current_url:
            self.open("/employee/leave")
        assert status in self.row("leave-table", reason).text

    def approve(self, reason):
        self.open("/manager/leave-approvals")
        self._decide(reason, "approve")
        self.row_gone(APPROVALS, reason)

    def reject(self, reason, note):
        self.open("/manager/leave-approvals")
        self._decide(reason, "reject")
        self.click_test_id("reject-confirm-button")
        self.text_contains("Say why")
        self.by_test_id("reject-reason-input").send_keys(note)
        self.click_test_id("reject-confirm-button")
        self.row_gone(APPROVALS, reason)

    def _decide(self, reason, decision):
        self.row(APPROVALS, reason).find_element("css selector", f"[data-testid^='{decision}-leave-']").click()
