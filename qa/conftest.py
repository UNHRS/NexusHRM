import os
import shutil

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options


@pytest.fixture
def base_url():
    return os.getenv("BASE_URL", "http://localhost:5173")


@pytest.fixture
def driver():
    options = Options()
    chromium_binary = shutil.which("chromium-browser") or shutil.which("chromium") or shutil.which("google-chrome")
    if chromium_binary:
        options.binary_location = chromium_binary
    if os.getenv("HEADLESS", "true").lower() == "true":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1440,1000")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    # Selenium finds or downloads the driver that matches the browser.
    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()


@pytest.fixture
def admin_user():
    return {"username": "admin", "password": "password123"}


@pytest.fixture
def manager_user():
    return {"username": "manager.recruitment", "password": "password123"}


@pytest.fixture
def employee_user():
    return {"username": "employee.aasha", "password": "password123"}
