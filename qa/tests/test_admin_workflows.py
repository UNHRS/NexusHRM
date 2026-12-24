from datetime import date

from qa.pages.admin_page import AdminPage
from qa.pages.dashboard_page import DashboardPage
from qa.pages.login_page import LoginPage


def test_payroll_draft_can_be_generated(driver, base_url, admin_user):
    LoginPage(driver, base_url).login(**admin_user)
    AdminPage(driver, base_url).generate_payroll()


def test_holiday_add_and_delete(driver, base_url, admin_user):
    LoginPage(driver, base_url).login(**admin_user)
    page = AdminPage(driver, base_url)
    page.add_holiday("QA Holiday", date(date.today().year, 1, 2).isoformat())
    page.delete_holiday("QA Holiday")


def test_announcement_reaches_employees_and_is_audited(driver, base_url, admin_user, employee_user):
    title = "QA announcement"
    login = LoginPage(driver, base_url)
    dashboard = DashboardPage(driver, base_url)
    page = AdminPage(driver, base_url)

    login.login(**admin_user)
    page.post_announcement(title, "Posted by the browser tests.")
    page.assert_audited(title)
    dashboard.logout()

    login.login(**employee_user)
    assert title in dashboard.by_test_id("dashboard-announcements").text
    dashboard.logout()

    login.login(**admin_user)
    page.delete_announcement(title)


def test_document_upload_and_delete(driver, base_url, admin_user, tmp_path):
    document = tmp_path / "qa-contract.txt"
    document.write_text("Signed.")
    LoginPage(driver, base_url).login(**admin_user)
    page = AdminPage(driver, base_url)
    page.upload_document(document)
    page.delete_document(document.name)
