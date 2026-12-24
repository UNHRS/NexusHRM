/** What other people may see about an employee when they appear on a record. */
export const employeeSummary = {
  id: true,
  fullName: true,
  designation: true,
  department: { select: { id: true, name: true } }
};
