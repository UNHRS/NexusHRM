import bcrypt from 'bcrypt';
import { finalizePayroll, generatePayroll } from '../src/services/payroll.service.js';
import { workingDates } from '../src/services/payslipCalculator.js';
import { recentMonths } from '../src/services/report.service.js';
import { addDays, startOfLocalDay, todayDate } from '../src/utils/dates.js';
import { prisma } from '../src/utils/prisma.js';

const passwordHash = await bcrypt.hash('password123', 10);
const today = todayDate();

const daysAgo = (days) => addDays(today, -days);

/** A clock time on a calendar date, in the company's time zone. */
function timeOn(date, hour, minute) {
  return new Date(startOfLocalDay(date).getTime() + (hour * 60 + minute) * 60 * 1000);
}

async function createEmployee({ user, employee }) {
  return prisma.employee.create({
    data: {
      ...employee,
      joiningDate: new Date(employee.joiningDate),
      user: {
        create: {
          username: user.username,
          passwordHash,
          role: user.role
        }
      }
    },
    include: { user: true }
  });
}

async function main() {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "AuditLog", "Announcement", "EmployeeDocument", "Holiday", "Candidate", "JobOpening", "LeaveRequest", "Attendance", "Payslip", "PayrollRun", "SalaryStructure", "User", "Employee", "Department" RESTART IDENTITY CASCADE');
  const currentYear = today.getUTCFullYear();

  const recruitment = await prisma.department.create({ data: { name: 'Recruitment Operations' } });
  const documentation = await prisma.department.create({ data: { name: 'Documentation' } });
  const compliance = await prisma.department.create({ data: { name: 'Compliance Desk' } });

  const admin = await createEmployee({
    user: { username: 'admin', role: 'ADMIN' },
    employee: {
      fullName: 'Anish Shrestha',
      email: 'anish.shrestha@nexushrm.local',
      phone: '9801000001',
      designation: 'HR Director',
      joiningDate: '2022-01-10',
      departmentId: recruitment.id
    }
  });

  const managerA = await createEmployee({
    user: { username: 'manager.recruitment', role: 'MANAGER' },
    employee: {
      fullName: 'Srijana Karki',
      email: 'srijana.karki@nexushrm.local',
      phone: '9801000002',
      designation: 'Recruitment Manager',
      joiningDate: '2022-04-15',
      departmentId: recruitment.id,
      managerId: admin.id
    }
  });

  const managerB = await createEmployee({
    user: { username: 'manager.docs', role: 'MANAGER' },
    employee: {
      fullName: 'Rabin Adhikari',
      email: 'rabin.adhikari@nexushrm.local',
      phone: '9801000003',
      designation: 'Documentation Manager',
      joiningDate: '2022-06-01',
      departmentId: documentation.id,
      managerId: admin.id
    }
  });

  const employees = [];
  const employeeSpecs = [
    ['employee.aasha', 'Aasha Gurung', 'aasha.gurung@nexushrm.local', 'Talent Acquisition Associate', recruitment.id, managerA.id],
    ['employee.bibek', 'Bibek Maharjan', 'bibek.maharjan@nexushrm.local', 'Sourcing Specialist', recruitment.id, managerA.id],
    ['employee.mina', 'Mina Rai', 'mina.rai@nexushrm.local', 'Onboarding Coordinator', recruitment.id, managerA.id],
    ['employee.prakash', 'Prakash Thapa', 'prakash.thapa@nexushrm.local', 'Documentation Officer', documentation.id, managerB.id],
    ['employee.sabina', 'Sabina Lama', 'sabina.lama@nexushrm.local', 'Records Analyst', documentation.id, managerB.id],
    ['employee.niraj', 'Niraj Basnet', 'niraj.basnet@nexushrm.local', 'Compliance Assistant', compliance.id, managerB.id]
  ];

  for (const [username, fullName, email, designation, departmentId, managerId] of employeeSpecs) {
    employees.push(await createEmployee({
      user: { username, role: 'EMPLOYEE' },
      employee: {
        fullName,
        email,
        phone: `98010${employees.length + 10}`.padEnd(10, '0'),
        designation,
        joiningDate: '2023-02-01',
        departmentId,
        managerId
      }
    }));
  }

  const allEmployees = [admin, managerA, managerB, ...employees];
  const salaryByDesignation = {
    'HR Director': [180000, 25000],
    'Recruitment Manager': [125000, 18000],
    'Documentation Manager': [120000, 16000],
    'Talent Acquisition Associate': [65000, 8000],
    'Sourcing Specialist': [60000, 7000],
    'Onboarding Coordinator': [62000, 7500],
    'Documentation Officer': [58000, 6500],
    'Records Analyst': [56000, 6000],
    'Compliance Assistant': [52000, 5000]
  };
  await prisma.salaryStructure.createMany({
    data: allEmployees.map((employee) => {
      const [basicSalary, allowances] = salaryByDesignation[employee.designation] || [50000, 5000];
      return { employeeId: employee.id, basicSalary, allowances, effectiveFrom: new Date('2023-01-01') };
    })
  });
  await prisma.holiday.createMany({
    data: [
      ['Nepali New Year (Baisakh 1)', `${currentYear}-04-14`],
      ['Buddha Jayanti', `${currentYear}-05-12`],
      ['Constitution Day', `${currentYear}-09-19`],
      ['Dashain - Ghatasthapana', `${currentYear}-10-11`],
      ['Dashain - Fulpati', `${currentYear}-10-17`],
      ['Dashain - Tika', `${currentYear}-10-21`],
      ['Tihar - Laxmi Puja', `${currentYear}-11-08`],
      ['Tihar - Bhai Tika', `${currentYear}-11-12`],
      ['Christmas Day', `${currentYear}-12-25`]
    ].map(([name, date]) => ({ name, date: new Date(`${date}T00:00:00.000Z`), year: currentYear }))
  });
  await prisma.announcement.create({ data: { title: 'Welcome to the new Nexus Operations workspace', body: 'Payroll, attendance, leave, and employee records now live in one place.', postedById: admin.id } });
  // Attendance for the two previous months and this one up to yesterday, so that
  // reports have a history and today's check-in can still be demonstrated.
  const months = recentMonths(3);
  const holidays = await prisma.holiday.findMany();
  const pastWorkingDates = months
    .flatMap(({ month, year }) => workingDates(month, year, holidays))
    .filter((date) => date < today);

  await prisma.attendance.createMany({
    data: allEmployees.flatMap((employee) =>
      pastWorkingDates.map((date, index) => {
        const absent = (employee.id * 5 + index) % 41 === 0;
        const late = !absent && (employee.id * 3 + index) % 11 === 0;
        return {
          employeeId: employee.id,
          date,
          checkIn: absent ? null : timeOn(date, late ? 10 : 9, late ? 35 : 40 + (employee.id % 10)),
          checkOut: absent ? null : timeOn(date, 18, employee.id % 30),
          status: absent ? 'ABSENT' : late ? 'LATE' : 'PRESENT'
        };
      })
    )
  });

  await prisma.leaveRequest.createMany({
    data: [
      {
        employeeId: employees[0].id,
        leaveType: 'ANNUAL',
        startDate: daysAgo(-7),
        endDate: daysAgo(-9),
        reason: 'Family function in Pokhara',
        status: 'PENDING'
      },
      {
        employeeId: employees[1].id,
        leaveType: 'SICK',
        startDate: daysAgo(3),
        endDate: daysAgo(2),
        reason: 'Medical appointment',
        status: 'APPROVED',
        approvedBy: managerA.id,
        decidedAt: new Date()
      },
      {
        employeeId: employees[3].id,
        leaveType: 'CASUAL',
        startDate: daysAgo(-2),
        endDate: daysAgo(-2),
        reason: 'Personal errand',
        status: 'PENDING'
      },
      {
        employeeId: employees[4].id,
        leaveType: 'UNPAID',
        startDate: daysAgo(5),
        endDate: daysAgo(4),
        reason: 'Travel',
        status: 'REJECTED',
        approvedBy: managerB.id,
        decisionNote: 'Two teammates are already away that week.',
        decidedAt: new Date()
      }
    ]
  });

  const recruiter = await prisma.jobOpening.create({
    data: {
      title: 'Senior Recruitment Specialist',
      departmentId: recruitment.id,
      location: 'Kathmandu',
      employmentType: 'FULL_TIME',
      status: 'OPEN',
      description: 'Lead sourcing, screening, and onboarding coordination for enterprise HR clients.'
    }
  });
  const records = await prisma.jobOpening.create({
    data: {
      title: 'Documentation Quality Analyst',
      departmentId: documentation.id,
      location: 'Lalitpur',
      employmentType: 'FULL_TIME',
      status: 'OPEN',
      description: 'Review employee files, verify compliance documents, and maintain audit-ready records.'
    }
  });
  await prisma.jobOpening.create({
    data: {
      title: 'Compliance Intern',
      departmentId: compliance.id,
      location: 'Hybrid',
      employmentType: 'INTERN',
      status: 'ON_HOLD',
      description: 'Support HR compliance reviews and checklist preparation.'
    }
  });

  await prisma.candidate.createMany({
    data: [
      { fullName: 'Asmita Khadka', email: 'asmita.khadka@example.com', phone: '9811000001', source: 'LinkedIn', stage: 'SCREENING', jobOpeningId: recruiter.id, notes: 'Strong sourcing background.' },
      { fullName: 'Kiran Poudel', email: 'kiran.poudel@example.com', phone: '9811000002', source: 'Referral', stage: 'INTERVIEW', jobOpeningId: recruiter.id, notes: 'Interview scheduled with Srijana.' },
      { fullName: 'Nisha Tamang', email: 'nisha.tamang@example.com', phone: '9811000003', source: 'Job portal', stage: 'APPLIED', jobOpeningId: records.id, notes: 'Needs document-control assessment.' },
      { fullName: 'Suman Bista', email: 'suman.bista@example.com', phone: '9811000004', source: 'Walk-in', stage: 'OFFER', jobOpeningId: records.id, notes: 'Offer draft pending.' }
    ]
  });

  // The two previous months are closed; the current one is left to generate.
  for (const { month, year } of months.slice(0, -1)) {
    const { run } = await generatePayroll(month, year);
    await finalizePayroll(run.id, admin.id);
  }

  console.log('Seed complete');
  console.log('Users: admin, manager.recruitment, manager.docs, employee.aasha, employee.bibek, employee.mina, employee.prakash, employee.sabina, employee.niraj');
  console.log('Password for all users: password123');
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
