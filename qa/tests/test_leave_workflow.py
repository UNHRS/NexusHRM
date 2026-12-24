from datetime import datetime

from qa.pages.dashboard_page import DashboardPage
from qa.pages.leave_page import LeavePage
from qa.pages.login_page import LoginPage

# Requests may not overlap, so every run books its own ten days.
FIRST_DAY = 60 + int(datetime.now().timestamp() // 60) % 2000 * 10


def test_leave_approve_workflow(driver, base_url, employee_user, manager_user):
    reason = f"QA approval {FIRST_DAY}"
    leave = LeavePage(driver, base_url)
    LoginPage(driver, base_url).login(**employee_user)
    leave.submit_leave(reason, days_ahead=FIRST_DAY)
    switch_user(driver, base_url, manager_user)
    leave.approve(reason)
    switch_user(driver, base_url, employee_user)
    leave.assert_status(reason, "Approved")


def test_leave_reject_workflow_requires_a_reason(driver, base_url, employee_user, manager_user):
    reason = f"QA rejection {FIRST_DAY}"
    note = "Team is short that week"
    leave = LeavePage(driver, base_url)
    LoginPage(driver, base_url).login(**employee_user)
    leave.submit_leave(reason, days_ahead=FIRST_DAY + 5)
    switch_user(driver, base_url, manager_user)
    leave.reject(reason, note)
    switch_user(driver, base_url, employee_user)
    leave.assert_status(reason, "Rejected")
    leave.assert_status(reason, note)


def switch_user(driver, base_url, user):
    DashboardPage(driver, base_url).logout()
    LoginPage(driver, base_url).login(**user)
