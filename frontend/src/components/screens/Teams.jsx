import React, { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { fetchTeams, createTeam, updateTeam, deleteTeam } from "../../store/slices/teamsSlice";
import { fetchEmployees } from "../../store/slices/employeeSlice";
import { fetchLokSabhas } from "../../store/slices/lokSabhaSlice";
import { fetchVidhanSabhas, fetchVidhanSabhasByLokSabha } from "../../store/slices/vidhanSabhaSlice";
import { fetchTeamEmployees, createTeamEmployee, deleteTeamEmployee } from "../../store/slices/teamEmployeeSlice";
import { fetchTeamVidhanConnects, createTeamVidhanConnect, deleteTeamVidhanConnect } from "../../store/slices/teamVidhanConnectSlice";

const Teams = () => {
	const dispatch = useAppDispatch();

  const { items: teams, loading: teamsLoading, pagination: teamsPagination } = useAppSelector((s) => s.teams);
  const { user } = useAppSelector((s) => s.auth);
	const { employees } = useAppSelector((s) => s.employees);
	const { items: teamEmployees, loading: teLoading } = useAppSelector((s) => s.teamEmployees);
	const { items: tvcItems, loading: tvcLoading } = useAppSelector((s) => s.teamVidhanConnect);
	const lokSabhas = useAppSelector((s) => s.lokSabha?.lokSabhas) || [];
	const vidhanSabhas = useAppSelector((s) => s.vidhanSabha?.vidhanSabhas) || [];

	const [selectedTeamId, setSelectedTeamId] = useState(null);
	const [newTeam, setNewTeam] = useState({ team_name: "", leader_employee_id: "", status: "1" });
	const [assignEmployeeId, setAssignEmployeeId] = useState("");
	const [makeLeader, setMakeLeader] = useState(false);
	const [connectForm, setConnectForm] = useState({ loksabha_id: "", vidhansabha_id: "" });

	const getEmployeeName = (emp) => {
		if (!emp) return "";
		const variants = [
			"full_name",
			"fullName",
			"employee_name",
			"employeeName",
			"emp_name",
			"empName",
			"name",
			"first_name_english",
			"last_name_english",
			"first_name",
			"last_name",
			"firstname",
			"lastname",
		];
		for (const key of variants) {
			if (emp[key]) return String(emp[key]);
		}
		const combined = [emp.first_name_english, emp.last_name_english].filter(Boolean).join(" ")
			|| [emp.first_name, emp.last_name].filter(Boolean).join(" ")
			|| [emp.firstname, emp.lastname].filter(Boolean).join(" ");
		if (combined) return combined;
		return `Employee ${emp.id}`;
	};

	const getLokName = (l) => {
		if (!l) return '';
		return l.loksabha_name || l.lok_sabha_name || l.name || l.title || `Lok Sabha ${l.id}`;
	};

	const getVidhanName = (v) => {
		if (!v) return '';
		return v.vidhansabha_name || v.vidhan_sabha_name || v.name || v.title || `Vidhan Sabha ${v.id}`;
	};

  const isAdmin = React.useMemo(() => {
    const roleName = String(user?.role?.name || user?.role_name || '').toLowerCase();
    const roleId = user?.role?.id ?? user?.role_id ?? null;
    const rolesArray = Array.isArray(user?.roles) ? user.roles : [];
    const hasAdminInArray = rolesArray.some((r) => (r?.name || r)?.toString().toLowerCase().includes('admin'));
    return roleId === 1 || roleName.includes('admin') || roleName.includes('super') || hasAdminInArray;
  }, [user]);

  const currentEmployeeId = React.useMemo(() => {
    return user?.employee_id ?? user?.employee?.id ?? null;
  }, [user]);

  useEffect(() => {
    // Backend should support returning only user's teams when user_only=1
    dispatch(fetchTeams({ page: 1, user_only: isAdmin ? 0 : 1 }));
		dispatch(fetchEmployees({ page: 1, sort_by: "created_at", sort_order: "desc" }));
		dispatch(fetchLokSabhas(1));
		dispatch(fetchVidhanSabhas({ page: 1 }));
  }, [dispatch, isAdmin]);

	useEffect(() => {
		if (selectedTeamId) {
			dispatch(fetchTeamEmployees({ team_id: selectedTeamId, page: 1 }));
			dispatch(fetchTeamVidhanConnects({ team_id: selectedTeamId, page: 1 }));
		}
	}, [dispatch, selectedTeamId]);

	const handleLokChange = (value) => {
		setConnectForm((p) => ({ ...p, loksabha_id: value, vidhansabha_id: "" }));
		if (value) {
			dispatch(fetchVidhanSabhasByLokSabha(Number(value)));
		}
	};

  const onCreateTeam = async (e) => {
		e.preventDefault();
		if (!newTeam.team_name.trim()) return;
		const payload = {
			team_name: newTeam.team_name.trim(),
			leader_employee_id: newTeam.leader_employee_id || null,
			status: newTeam.status || "1",
		};
    // Non-admins should only create their own teams; backend can attach owner automatically
    const action = await dispatch(createTeam(payload));
		const created = action?.payload;
		setNewTeam({ team_name: "", leader_employee_id: "", status: "1" });
		if (created && created.id) {
			setSelectedTeamId(created.id);
		}
    dispatch(fetchTeams({ page: teamsPagination?.current_page || 1, user_only: isAdmin ? 0 : 1 }));
	};

  const onSetLeader = async (teamId, leaderId) => {
    // Non-admins can edit only their own teams on UI side; backend should also enforce
    await dispatch(updateTeam({ id: teamId, payload: { leader_employee_id: leaderId || null } }));
    dispatch(fetchTeams({ page: teamsPagination?.current_page || 1, user_only: isAdmin ? 0 : 1 }));
  };

  const onDeleteTeam = async (teamId) => {
    await dispatch(deleteTeam(teamId));
    if (selectedTeamId === teamId) setSelectedTeamId(null);
    dispatch(fetchTeams({ page: 1, user_only: isAdmin ? 0 : 1 }));
  };

  const selectedTeam = useMemo(() => teams.find((t) => t.id === selectedTeamId) || null, [teams, selectedTeamId]);

  // Extra safety: client-side filter for non-admins
  const visibleTeams = useMemo(() => {
    if (isAdmin) return teams;
    if (!currentEmployeeId) return [];
    return teams.filter((t) => Number(t.leader_employee_id) === Number(currentEmployeeId));
  }, [teams, isAdmin, currentEmployeeId]);

	const onAssignEmployee = async (e) => {
		e.preventDefault();
		if (!selectedTeamId || !assignEmployeeId) return;
		await dispatch(createTeamEmployee({ team_id: selectedTeamId, employee_id: Number(assignEmployeeId) }));
		if (makeLeader) {
			await onSetLeader(selectedTeamId, Number(assignEmployeeId));
		}
		setAssignEmployeeId("");
		setMakeLeader(false);
		dispatch(fetchTeamEmployees({ team_id: selectedTeamId, page: 1 }));
	};

	const onRemoveAssignment = async (assignmentId) => {
		await dispatch(deleteTeamEmployee(assignmentId));
		dispatch(fetchTeamEmployees({ team_id: selectedTeamId, page: 1 }));
	};

	const onAddConnect = async (e) => {
		e.preventDefault();
		if (!selectedTeamId) return;
		const payload = {
			team_id: selectedTeamId,
			loksabha_id: connectForm.loksabha_id ? Number(connectForm.loksabha_id) : null,
			vidhansabha_id: connectForm.vidhansabha_id ? Number(connectForm.vidhansabha_id) : null,
		};
		await dispatch(createTeamVidhanConnect(payload));
		setConnectForm({ loksabha_id: "", vidhansabha_id: "" });
		dispatch(fetchTeamVidhanConnects({ team_id: selectedTeamId, page: 1 }));
	};

	const onRemoveConnect = async (id) => {
		await dispatch(deleteTeamVidhanConnect(id));
		dispatch(fetchTeamVidhanConnects({ team_id: selectedTeamId, page: 1 }));
	};

	return (
		<div className="employee-management">
			<div className="employee-header">
				<div className="header-content">
					<h1>{selectedTeam ? `Team: ${selectedTeam.team_name}` : 'Teams'}</h1>
					<p>{selectedTeam ? 'Assign employees and map Lok/Vidhan' : 'Teams add karen, employees assign karein (leader tick), aur Lok/Vidhan mapping karein.'}</p>
				</div>
				{selectedTeam && (
					<button className="btn btn-secondary" onClick={() => setSelectedTeamId(null)}>Back</button>
				)}
			</div>

			{/* LIST VIEW: Create + Table */}
			{!selectedTeam && (
				<>
                <div className="advanced-filters">
                        {!isAdmin && (
                          <div className="alert alert-info" style={{ marginBottom: 12 }}>
                            You can see and edit only your teams.
                          </div>
                        )}
						<form className="form-grid" onSubmit={onCreateTeam}>
							<div className="form-group">
								<label>Team Name</label>
								<input
									type="text"
									placeholder="Enter team name"
									value={newTeam.team_name}
									onChange={(e) => setNewTeam((p) => ({ ...p, team_name: e.target.value }))}
									required
								/>
							</div>
							<div className="form-group">
								<label>Leader (Employee)</label>
								<select
									value={newTeam.leader_employee_id}
									onChange={(e) => setNewTeam((p) => ({ ...p, leader_employee_id: e.target.value }))}
								>
									<option value="">Select leader (optional)</option>
									{employees.map((emp) => (
										<option key={emp.id} value={emp.id}>
											{getEmployeeName(emp)}
										</option>
									))}
								</select>
							</div>
							<div className="form-group">
								<label>Status</label>
								<select value={newTeam.status} onChange={(e) => setNewTeam((p) => ({ ...p, status: e.target.value }))}>
									<option value="1">Active</option>
									<option value="0">Inactive</option>
								</select>
							</div>
							<div className="form-group">
								<label>&nbsp;</label>
								<button className="btn btn-primary" type="submit" disabled={teamsLoading}>Create Team</button>
							</div>
						</form>
					</div>

                  <div className="employee-list-section">
						<div className="list-header">
                          <div className="list-header-left">
                                <h2>Teams</h2>
                                <div className="pagination-info">{visibleTeams.length} teams</div>
							</div>
                            <button className="refresh-btn" onClick={() => dispatch(fetchTeams({ page: teamsPagination?.current_page || 1, user_only: isAdmin ? 0 : 1 }))}>Refresh</button>
						</div>
                        <div className="modern-table-container">
							<table className="modern-table">
								<thead>
									<tr>
										<th>ID</th>
										<th>Name</th>
										<th>Leader</th>
										<th>Status</th>
										<th>Actions</th>
								</tr>
							</thead>
							<tbody>
                                {visibleTeams.map((t) => (
									<tr key={t.id} className={selectedTeamId === t.id ? "row-selected" : ""}>
										<td className="id-cell">#{t.id}</td>
										<td className="name-cell">{t.team_name}</td>
										<td>
											<select value={t.leader_employee_id || ""} onChange={(e) => onSetLeader(t.id, e.target.value)}>
												<option value="">No leader</option>
												{employees.map((emp) => (
													<option key={emp.id} value={emp.id}>
														{getEmployeeName(emp)}
													</option>
												))}
											</select>
										</td>
										<td>
											<span className={`status-badge ${String(t.status) === "1" ? "status-active" : "status-inactive"}`}>
												{String(t.status) === "1" ? "Active" : "Inactive"}
											</span>
										</td>
										<td className="actions-cell">
											<button className="btn-outline" onClick={() => setSelectedTeamId(t.id)}>Open</button>
											<button className="btn-outline" onClick={() => onDeleteTeam(t.id)}>Delete</button>
										</td>
									</tr>
								))}
                                {visibleTeams.length === 0 && (
									<tr>
										<td colSpan="5">
											<div className="empty-state">
												<div className="empty-icon">👥</div>
												<h3>No teams yet</h3>
												<p>Create your first team using the form above.</p>
											</div>
										</td>
									</tr>
								)}
							</tbody>
						</table>
						</div>
					</div>
				</>
			)}

			{/* DETAIL VIEW: Team Assignments */}
			{selectedTeam && (
				<div className="employee-list-section" style={{ marginTop: 16 }}>
					<div className="list-header">
						<div className="list-header-left">
							<h2>Assignments</h2>
							<div className="pagination-info">Manage team resources</div>
						</div>
						<button className="refresh-btn" onClick={() => { dispatch(fetchTeamEmployees({ team_id: selectedTeam.id, page: 1 })); dispatch(fetchTeamVidhanConnects({ team_id: selectedTeam.id, page: 1 })); }}>Refresh</button>
					</div>

					<div className="modal-form">
						<div className="form-grid">
							<div className="form-group">
								<label>Add Employee to Team</label>
								<div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
									<select value={assignEmployeeId} onChange={(e) => setAssignEmployeeId(e.target.value)}>
										<option value="">Select employee</option>
										{employees.map((emp) => (
											<option key={emp.id} value={emp.id}>
												{getEmployeeName(emp)}
											</option>
										))}
									</select>
									<label className="checkbox-label">
										<input type="checkbox" checked={makeLeader} onChange={(e) => setMakeLeader(e.target.checked)} />
										<span className="checkmark"></span>
										<span>Make leader</span>
									</label>
									<button className="btn btn-primary" onClick={onAssignEmployee} disabled={!assignEmployeeId || teLoading}>Add</button>
								</div>
							</div>

							<div className="form-group">
								<label>Assign Lok/Vidhan</label>
								<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
									<select value={connectForm.loksabha_id} onChange={(e) => handleLokChange(e.target.value)}>
										<option value="">Select Lok Sabha (optional)</option>
										{(lokSabhas || []).map((l) => (
											<option key={l.id} value={l.id}>{getLokName(l)}</option>
										))}
									</select>
									<select value={connectForm.vidhansabha_id} onChange={(e) => setConnectForm((p) => ({ ...p, vidhansabha_id: e.target.value }))}>
										<option value="">Select Vidhan Sabha (optional)</option>
										{(vidhanSabhas || []).map((v) => (
											<option key={v.id} value={v.id}>{getVidhanName(v)}</option>
										))}
									</select>
									<button className="btn btn-primary" onClick={onAddConnect} disabled={tvcLoading}>Assign</button>
								</div>
							</div>
						</div>

						<div className="modern-table-container" style={{ marginTop: 12 }}>
							<table className="modern-table">
								<thead>
									<tr>
										<th colSpan="3">Team Employees</th>
									</tr>
									<tr>
										<th>ID</th>
										<th>Employee</th>
										<th>Actions</th>
									</tr>
								</thead>
								<tbody>
									{teamEmployees.filter((i) => i.team_id === selectedTeam.id).map((i) => (
										<tr key={i.id}>
											<td className="id-cell">#{i.id}</td>
											<td>{(() => {
												const emp = employees.find((e) => e.id === i.employee_id);
												return emp ? getEmployeeName(emp) : i.employee_id;
											})()}</td>
											<td className="actions-cell">
												<button className="btn-outline" onClick={() => onRemoveAssignment(i.id)}>Remove</button>
											</td>
										</tr>
									))}
									{teamEmployees.filter((i) => i.team_id === selectedTeam.id).length === 0 && (
										<tr>
											<td colSpan="3">
												<div className="empty-state"><div className="empty-icon">🧑‍🤝‍🧑</div><p>No employees assigned yet.</p></div>
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>

						<div className="modern-table-container" style={{ marginTop: 16 }}>
							<table className="modern-table">
								<thead>
									<tr>
										<th colSpan="4">Team Lok/Vidhan Connections</th>
									</tr>
									<tr>
										<th>ID</th>
										<th>Lok Sabha</th>
										<th>Vidhan Sabha</th>
										<th>Actions</th>
									</tr>
								</thead>
								<tbody>
									{tvcItems.filter((i) => i.team_id === selectedTeam.id).map((c) => (
										<tr key={c.id}>
											<td className="id-cell">#{c.id}</td>
											<td>{(() => {
												const embedded = c.lok_sabha || c.loksabha || c.loksabha_details;
												if (embedded) return getLokName(embedded);
												const l = (lokSabhas || []).find((x) => x.id === c.loksabha_id);
												return l ? getLokName(l) : c.loksabha_id || '-';
											})()}</td>
											<td>{(() => {
												const embeddedV = c.vidhan_sabha || c.vidhansabha || c.vidhansabha_details;
												if (embeddedV) return getVidhanName(embeddedV);
												const v = (vidhanSabhas || []).find((x) => x.id === c.vidhansabha_id);
												return v ? getVidhanName(v) : c.vidhansabha_id || '-';
											})()}</td>
											<td className="actions-cell">
												<button className="btn-outline" onClick={() => onRemoveConnect(c.id)}>Remove</button>
											</td>
										</tr>
									))}
									{tvcItems.filter((i) => i.team_id === selectedTeam.id).length === 0 && (
										<tr>
											<td colSpan="4">
												<div className="empty-state"><div className="empty-icon">🗺️</div><p>No Lok/Vidhan connections yet.</p></div>
											</td>
										</tr>
									)}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default Teams;
