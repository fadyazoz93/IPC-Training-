import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createTablesAndMigrate,
  getAllDataDb,
  saveTrainingSessionDb,
  savePlanDb,
  savePlanBatchDb,
  updateEmployeesBulkDb,
  deleteEmployeeDb,
  saveSettingsItemDb,
  deleteSettingsItemDb,
  renamePolicyDb,
  fetchPlanFromGoogleSheetDb,
  saveImportedPlanDb,
  updateSessionTrainerDb,
  updateSessionPoliciesDb,
  updateSessionDateDb,
  deleteTrainingSessionDb,
  addTraineesToSessionDb,
  testPreviousTursoDb,
  importFromPreviousTursoDb,
  getCentersDb,
  addCenterDb,
  deleteCenterDb,
  getDepartmentsDb,
  addDepartmentDb,
  renameDepartmentDb,
  deleteDepartmentDb,
  saveVisitDaysDb
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize database on startup
createTablesAndMigrate().then(() => {
  console.log("Database initialization finished.");
}).catch(err => {
  console.error("Database initialization failed:", err);
});

app.post('/api/gas', async (req, res) => {
  try {
    const { func, args = [], center: bodyCenter, department: bodyDepartment } = req.body || {};
    const activeCenter =
      (typeof bodyCenter === 'string' && bodyCenter.trim() && !bodyCenter.includes('[object'))
        ? bodyCenter.trim()
        : (args[0] && typeof args[0] === 'object' && typeof args[0].center === 'string' && args[0].center.trim())
          ? args[0].center.trim()
          : "";
    const activeDepartment =
      (typeof bodyDepartment === 'string' && bodyDepartment.trim() && !bodyDepartment.includes('[object'))
        ? bodyDepartment.trim()
        : (args[0] && typeof args[0] === 'object' && typeof args[0].department === 'string' && args[0].department.trim())
          ? args[0].department.trim()
          : "";

    console.log(`Executing database operation via Express: ${func}${activeCenter ? ` [Center: ${activeCenter}]` : ''}${activeDepartment ? ` [Dept: ${activeDepartment}]` : ''}`);

    let result;

    if (func === 'getCenters') {
      result = await getCentersDb(Boolean(args[0]?.forceRefresh || args[0] === true));
    } else if (func === 'addCenter') {
      const centerName = typeof args[0] === 'string' ? args[0] : args[0]?.name;
      const trainingDays = typeof args[0] === 'object' && args[0] !== null ? (args[0].trainingDays ?? args[0].days ?? []) : (args[1] ?? []);
      result = await addCenterDb(centerName, trainingDays);
    } else if (func === 'deleteCenter') {
      const centerName = typeof args[0] === 'string' ? args[0] : args[0]?.name;
      result = await deleteCenterDb(centerName);
    } else if (func === 'getDepartments') {
      const targetCenter = typeof args[0] === 'string' ? args[0] : (args[0]?.center || activeCenter);
      result = await getDepartmentsDb(targetCenter);
    } else if (func === 'addDepartment') {
      const targetCenter = (args[0] && typeof args[0] === 'object' && args[0].center) ? args[0].center : (typeof args[1] === 'string' ? args[0] : activeCenter);
      const deptName = (args[0] && typeof args[0] === 'object') ? (args[0].department || args[0].name) : (typeof args[1] === 'string' ? args[1] : args[0]);
      result = await addDepartmentDb(targetCenter, deptName);
    } else if (func === 'renameDepartment') {
      const payload = (args[0] && typeof args[0] === 'object') ? args[0] : null;
      const targetCenter = payload?.center || (typeof args[2] === 'string' ? args[0] : activeCenter);
      const oldName = payload ? (payload.oldName || payload.oldDepartment || payload.department) : (typeof args[2] === 'string' ? args[1] : args[0]);
      const newName = payload ? (payload.newName || payload.newDepartment || payload.name) : (typeof args[2] === 'string' ? args[2] : args[1]);
      result = await renameDepartmentDb(targetCenter, oldName, newName);
    } else if (func === 'deleteDepartment') {
      const targetCenter = (args[0] && typeof args[0] === 'object' && args[0].center) ? args[0].center : (typeof args[1] === 'string' ? args[0] : activeCenter);
      const deptName = (args[0] && typeof args[0] === 'object') ? (args[0].department || args[0].name) : (typeof args[1] === 'string' ? args[1] : args[0]);
      result = await deleteDepartmentDb(targetCenter, deptName);
    } else if (func === 'testPreviousTursoDb') {
      result = await testPreviousTursoDb(args[0]);
    } else if (func === 'importFromPreviousTursoDb') {
      const importPayload = args[0] && typeof args[0] === 'object'
        ? { ...args[0], targetCenter: args[0].targetCenter || activeCenter, targetDepartment: args[0].targetDepartment || activeDepartment }
        : args[0];
      result = await importFromPreviousTursoDb(importPayload);
    } else if (func === 'getAllData') {
      if (typeof args[0] === 'string') {
        result = await getAllDataDb({ center: args[0], department: activeDepartment, forceRefresh: Boolean(args[1]) });
      } else if (args[0] && typeof args[0] === 'object') {
        result = await getAllDataDb({ ...args[0], center: args[0].center || activeCenter, department: args[0].department || activeDepartment });
      } else {
        result = await getAllDataDb({ center: activeCenter, department: activeDepartment });
      }
    } else if (func === 'saveTrainingSession') {
      result = await saveTrainingSessionDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'addTraineesToSession') {
      result = await addTraineesToSessionDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'savePlan') {
      result = await savePlanDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'savePlanBatch') {
      result = await savePlanBatchDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'updateEmployeesBulk') {
      result = await updateEmployeesBulkDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'deleteEmployee') {
      result = await deleteEmployeeDb(args[0], args[1], activeCenter, activeDepartment);
    } else if (func === 'saveSettingsItem') {
      result = await saveSettingsItemDb(args[0], args[1], activeCenter, activeDepartment);
    } else if (func === 'deleteSettingsItem') {
      result = await deleteSettingsItemDb(args[0], args[1], activeCenter, activeDepartment);
    } else if (func === 'renamePolicy') {
      result = await renamePolicyDb(args[0], args[1], activeCenter, activeDepartment);
    } else if (func === 'saveVisitDays') {
      const targetCenter = (args[0] && typeof args[0] === 'object' && !Array.isArray(args[0]) && args[0].center)
        ? String(args[0].center).trim()
        : (typeof args[1] === 'string' && args[1].trim() ? args[1].trim() : activeCenter);
      result = await saveVisitDaysDb(args[0], targetCenter, activeDepartment);
    } else if (func === 'fetchPlanFromGoogleSheet') {
      result = await fetchPlanFromGoogleSheetDb(args[0], activeCenter);
    } else if (func === 'saveImportedPlan') {
      result = await saveImportedPlanDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'updateSessionTrainer') {
      result = await updateSessionTrainerDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'updateSessionPolicies') {
      result = await updateSessionPoliciesDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'updateSessionDate') {
      result = await updateSessionDateDb(args[0], activeCenter, activeDepartment);
    } else if (func === 'deleteTrainingSession') {
      result = await deleteTrainingSessionDb(args[0], activeCenter, activeDepartment);
    } else {
      return res.status(400).json({ status: 'error', message: `Function not found: ${func}` });
    }

    res.json({ status: 'success', data: result });
  } catch (err) {
    console.error(`Error executing ${req.body?.func || 'unknown'}:`, err);
    res.status(500).json({ status: 'error', message: err.toString() });
  }
});

// Serve static files from the React app
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// The catchall handler
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || path.extname(req.path)) {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

export default app;
