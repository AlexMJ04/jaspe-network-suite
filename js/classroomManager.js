/**
 * ============================================================================
 * JASPE NETWORK SUITE — CLASSROOM, LAN STATIONS, WORK GROUPS & GRADING MANAGER
 * Real-Time LAN & Online Classroom Supervision:
 *  - LAN Master: Live LAN Student Stations, Multi-Station Work Groups (2, 3, N),
 *    Read-Only Live Supervision (even on blank projects!), Mandatory Class Broadcast,
 *    Grade Assignment/Reset & Student Removal (NO join codes needed in LAN!)
 *  - Online Teacher: Create/Rename/Delete Virtual Classrooms with Access Code,
 *    Multi-Student Work Groups (2..N), Read-Only Supervision, Grading & Expulsion
 *  - LAN & Online Students: Join/View Classrooms, Direct Teamwork Sync & Real Grades
 * Zero Mock / Zero Invented Students, Classrooms or Workstations
 * ============================================================================
 */

(function (window) {
  'use strict';

  class ClassroomManager {
    constructor() {
      this.classrooms = [];
      this.selectedClassIndex = 0;
      this.isObservingStudent = false;
      this.observedTargetKey = null;
      this.observedLabel = null;
      this._teacherSavedTopology = null;
    }

    getApiBase() {
      if (window.JASPE_NET_CONFIG) {
        return window.JASPE_NET_CONFIG.getApiBase();
      }
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        return window.location.origin;
      }
      return 'http://localhost:8080';
    }

    onRealtimeLanUpdate() {
      this.refreshOpenModals();
    }

    refreshOpenModals() {
      const tModal = document.getElementById('modal-classroom-teacher');
      if (tModal && tModal.style.display === 'flex') {
        this.showTeacherModal();
      }
      const gModal = document.getElementById('modal-gradebook-dashboard');
      if (gModal && gModal.style.display === 'flex') {
        this.showGradebookModal();
      }
      const sModal = document.getElementById('modal-classroom-student');
      if (sModal && sModal.style.display === 'flex') {
        this.showStudentClassroomModal();
      }
    }

    /* ------------------------------------------------------------------------
       1. TEACHER MODAL: LAN STATIONS & GROUPS vs ONLINE VIRTUAL CLASSROOMS
       ------------------------------------------------------------------------ */
    async showTeacherModal() {
      const user = window.authManager?.getCurrentUser();
      if (!user) return;
      const isLan = Boolean(user.isLanMode);

      let modal = document.getElementById('modal-classroom-teacher');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-classroom-teacher';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      if (isLan) {
        await this._renderTeacherLanModal(modal, user);
      } else {
        await this._renderTeacherOnlineModal(modal, user);
      }
    }

    async _renderTeacherLanModal(modal, user) {
      let lanStations = window.collaborationEngine?.lanStations || [];
      let lanGroups = window.collaborationEngine?.lanGroups || [];
      let lanGrades = window.collaborationEngine?.lanGrades || {};

      try {
        const resp = await fetch(`${this.getApiBase()}/api/classrooms?isLan=true`);
        if (resp.ok) {
          const data = await resp.json();
          lanStations = data.lanStations || [];
          lanGroups = data.lanGroups || [];
          lanGrades = data.lanGrades || {};
        }
      } catch (e) { }

      const myStationId = window.authManager?.getStationId();
      const studentStations = lanStations.filter(st => !st.isMaster && st.stationId !== myStationId);
      const isBroadcasting = Boolean(window.collaborationEngine?.isBroadcastingClass);

      const stationsHtml = studentStations.length > 0 ? studentStations.map(st => {
        const gRec = lanGrades[st.username] || lanGrades[st.stationId];
        const gradeVal = (gRec && gRec.grade !== null && gRec.grade !== undefined) ? gRec.grade : st.grade;
        return `
          <div class="hub-project-item" style="padding:10px 14px;background:#181818;border:1px solid #333;margin-bottom:6px;gap:10px">
            <div style="display:flex;align-items:center;gap:10px;flex:1">
              <input type="checkbox" class="chk-group-member" value="${this._esc(st.stationId)}" data-label="${this._esc(st.name)}" style="accent-color:#38bdf8;width:15px;height:15px;cursor:pointer" title="Seleccionar estación para crear grupo">
              <div>
                <div style="font-size:12.5px;font-weight:700;color:#ffffff">
                  <span style="color:#4ade80">●</span> ${this._esc(st.name)}
                  <span style="font-weight:400;color:#888888;font-size:11px">(@${this._esc(st.username)} • IP ${this._esc(st.ip)})</span>
                  ${st.groupName ? `<span style="font-size:10px;background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid #0284c7;padding:2px 6px;border-radius:4px;margin-left:6px">👥 ${this._esc(st.groupName)}</span>` : `<span style="font-size:10px;background:#262626;color:#9ca3af;padding:2px 6px;border-radius:4px;margin-left:6px">Individual</span>`}
                </div>
                <div style="font-size:11px;color:#9ca3af;margin-top:2px">
                  Lienzo activo: <strong style="color:#e2e8f0">${st.nodesCount || 0} equipos / ${st.linksCount || 0} cables</strong> • Nota: <strong style="color:${gradeVal !== null && gradeVal !== undefined ? '#4ade80' : '#94a3b8'}">${gradeVal !== null && gradeVal !== undefined ? gradeVal + '/20' : 'Pendiente'}</strong>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="hub-btn-open-proj" data-action="observe-station" data-target="${this._esc(st.stationId)}" data-label="${this._esc(st.name)}" style="background:#265787;font-size:11px;padding:5px 10px">
                👁 Supervisar Estación
              </button>
              <button class="hub-section-action-btn" data-action="grade-lan" data-username="${this._esc(st.username)}" data-name="${this._esc(st.name)}" style="border-color:#22c55e;color:#4ade80;font-size:11px">
                Calificar
              </button>
              <button class="hub-section-action-btn" data-action="remove-lan-student" data-username="${this._esc(st.username)}" style="border-color:#ef4444;color:#ef4444;font-size:11px" title="Retirar alumno">
                🗑 Eliminar
              </button>
            </div>
          </div>
        `;
      }).join('') : `
        <div style="text-align:center;padding:24px 16px;background:#141414;border:1px dashed #333333;border-radius:6px;color:#888888;font-size:12px">
          No hay otras computadoras de estudiantes conectadas a la red LAN del laboratorio en este momento.
          <div style="font-size:10.5px;color:#666;margin-top:4px">Cuando los alumnos abran la aplicación en modo LAN aparecerán aquí en tiempo real automáticamente sin códigos de sala.</div>
        </div>
      `;

      const groupsHtml = lanGroups.length > 0 ? lanGroups.map(g => {
        const memberNames = g.members.map(mId => {
          const found = studentStations.find(s => s.stationId === mId || s.username === mId);
          return found ? found.name : mId;
        }).join(', ');
        return `
          <div class="hub-project-item" style="padding:10px 14px;background:#16202c;border:1px solid #28446b;margin-bottom:6px">
            <div>
              <div style="font-size:12.5px;font-weight:700;color:#7ab8f5">👥 ${this._esc(g.name)} (${g.members.length} estaciones)</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:2px">Integrantes: ${this._esc(memberNames)}</div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="hub-btn-open-proj" data-action="observe-group" data-target="${this._esc(g.id)}" data-label="${this._esc(g.name)}" style="background:#0284c7;font-size:11px;padding:5px 10px">
                👁 Revisar Espacio Grupal
              </button>
              <button class="hub-section-action-btn" data-action="delete-lan-group" data-group-id="${this._esc(g.id)}" style="border-color:#ef4444;color:#f87171;font-size:11px">
                Disolver
              </button>
            </div>
          </div>
        `;
      }).join('') : `
        <div style="text-align:center;padding:14px;background:#141414;border:1px dashed #333;border-radius:6px;color:#777;font-size:11.5px">
          No hay grupos conformados. Marca 2, 3 o más estaciones arriba para unirlas en un mismo proyecto grupal.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:740px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">
              ★ Mis Aulas y Estaciones LAN — Puesto MÁSTER Permanente
            </h3>
            <button class="suite-modal-close" id="btn-close-teacher-modal">×</button>
          </div>

          <div class="suite-modal-body" style="max-height:76vh;overflow-y:auto;padding:18px 20px;gap:16px">
            <!-- Broadcast Class Banner -->
            <div style="background:#172334;border:1px solid #2a4365;border-radius:6px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
              <div>
                <div style="font-size:13px;font-weight:700;color:#ffffff">Clase Explicativa en Vivo (Pantalla Obligatoria en Alumnos)</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:2px">Comparte tu proyecto actual en tiempo real para que se refleje obligatoriamente en todas las estaciones del laboratorio.</div>
              </div>
              <button class="hub-btn-open-proj" id="btn-modal-toggle-broadcast" style="background:${isBroadcasting ? '#dc2626' : '#0284c7'};border-color:${isBroadcasting ? '#ef4444' : '#38bdf8'};font-size:11.5px;padding:7px 14px">
                ${isBroadcasting ? '🔴 Detener Transmisión' : '📡 Compartir Mi Pantalla a Estudiantes'}
              </button>
            </div>

            <!-- Connected LAN Student Stations -->
            <div class="auth-form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px">
                <label class="auth-label" style="margin:0">Estaciones de Estudiantes en Red Local (${studentStations.length} conectadas)</label>
                <div style="display:flex;gap:6px;align-items:center">
                  <input type="text" id="input-new-lan-group-name" class="auth-input" placeholder="Nombre de Grupo (ej. Equipo 1)" style="width:190px;padding:4px 8px;font-size:11.5px">
                  <button class="hub-btn-open-proj" id="btn-create-lan-group" style="font-size:11px;padding:5px 10px;background:#0369a1">
                    👥 Agrupar Seleccionadas
                  </button>
                </div>
              </div>
              <div>${stationsHtml}</div>
            </div>

            <!-- Active LAN Work Groups -->
            <div class="auth-form-group">
              <label class="auth-label">Grupos / Equipos de Trabajo Activos (${lanGroups.length})</label>
              <div>${groupsHtml}</div>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-teacher-footer">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-teacher-modal').onclick = close;
      modal.querySelector('#btn-close-teacher-footer').onclick = close;

      modal.querySelector('#btn-modal-toggle-broadcast').onclick = () => {
        close();
        window.collaborationEngine?.toggleTeacherBroadcast();
      };

      modal.querySelector('#btn-create-lan-group').onclick = async () => {
        const checked = Array.from(modal.querySelectorAll('.chk-group-member:checked')).map(c => c.value);
        if (checked.length < 2) {
          window.app?._showToast('Selecciona al menos 2 estaciones con las casillas para formar un grupo.', 'warning');
          return;
        }
        const gName = modal.querySelector('#input-new-lan-group-name').value.trim() || `Grupo LAN ${lanGroups.length + 1}`;
        const resp = await fetch(`${this.getApiBase()}/api/classrooms/groups/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isLan: true, name: gName, members: checked })
        });
        if (resp.ok) {
          window.app?._showToast(`Grupo «${gName}» conformado con ${checked.length} estaciones.`, 'success');
          this.showTeacherModal();
        }
      };

      modal.querySelectorAll('[data-action="delete-lan-group"]').forEach(btn => {
        btn.onclick = async () => {
          await fetch(`${this.getApiBase()}/api/classrooms/groups/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: true, groupId: btn.dataset.groupId })
          });
          this.showTeacherModal();
        };
      });

      modal.querySelectorAll('[data-action="observe-station"], [data-action="observe-group"]').forEach(btn => {
        btn.onclick = () => {
          close();
          this.startObservingStudent(btn.dataset.target, btn.dataset.label);
        };
      });

      modal.querySelectorAll('[data-action="grade-lan"]').forEach(btn => {
        btn.onclick = () => {
          const uname = btn.dataset.username;
          const sname = btn.dataset.name;
          const cur = lanGrades[uname] || {};
          this.openGradingDialog({
            isLan: true,
            classId: null,
            username: uname,
            name: sname,
            grade: cur.grade ?? null,
            feedback: cur.feedback || ''
          });
        };
      });

      modal.querySelectorAll('[data-action="remove-lan-student"]').forEach(btn => {
        btn.onclick = async () => {
          const uname = btn.dataset.username;
          if (!(await window.jaspeModal.confirm(`¿Retirar registros y membresías de grupo de @${uname}?`, 'Retirar Estudiante', true))) return;
          await fetch(`${this.getApiBase()}/api/classrooms/remove-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: true, studentUsername: uname })
          });
          this.showTeacherModal();
        };
      });
    }

    async _renderTeacherOnlineModal(modal, user) {
      try {
        const resp = await fetch(`${this.getApiBase()}/api/classrooms?username=${encodeURIComponent(user.username)}&role=docente&isLan=false`);
        if (resp.ok) {
          const data = await resp.json();
          this.classrooms = data.classrooms || [];
        }
      } catch (e) { }

      if (this.selectedClassIndex >= this.classrooms.length) {
        this.selectedClassIndex = 0;
      }

      const cls = this.classrooms[this.selectedClassIndex] || null;
      const isBroadcasting = Boolean(window.collaborationEngine?.isBroadcastingClass);

      if (!cls) {
        modal.innerHTML = `
          <div class="suite-modal-window" style="max-width:560px">
            <div class="suite-modal-header">
              <h3 class="suite-modal-title">Aulas Virtuales y Observador Docente</h3>
              <button class="suite-modal-close" id="btn-close-teacher-modal">×</button>
            </div>
            <div class="suite-modal-body" style="text-align:center;padding:32px 24px;gap:14px">
              <div style="font-size:14px;font-weight:700;color:#ffffff">Aún no has creado ningún aula virtual</div>
              <p style="font-size:12px;color:#9ca3af;margin:0">Crea un aula para generar un código de acceso real, recibir a tus estudiantes, armar equipos de trabajo y supervisar sus topologías en tiempo real.</p>
              <div style="display:flex;gap:8px;max-width:420px;margin:8px auto 0;width:100%">
                <input type="text" id="input-first-class-name" class="auth-input" placeholder="Ej. Redes de Telecomunicaciones I">
                <button class="hub-btn-open-proj" id="btn-create-first-class" style="white-space:nowrap;padding:0 16px">+ Crear Aula</button>
              </div>
            </div>
            <div class="suite-modal-footer">
              <button class="hub-section-action-btn" id="btn-close-teacher-footer">Cerrar</button>
            </div>
          </div>
        `;
        const close = () => { modal.style.display = 'none'; };
        modal.querySelector('#btn-close-teacher-modal').onclick = close;
        modal.querySelector('#btn-close-teacher-footer').onclick = close;
        modal.querySelector('#btn-create-first-class').onclick = async () => {
          const name = modal.querySelector('#input-first-class-name').value.trim();
          if (!name) return;
          await this._apiCreateClassroom(name, user);
          this.showTeacherModal();
        };
        return;
      }

      const classroomOptions = this.classrooms.map((c, idx) =>
        `<option value="${idx}" ${idx === this.selectedClassIndex ? 'selected' : ''}>${this._esc(c.name)} (${this._esc(c.code)}) — ${(c.students || []).length} alumnos</option>`
      ).join('');

      const groups = cls.groups || [];
      const studentsRows = (cls.students || []).length > 0 ? cls.students.map(s => {
        const grp = groups.find(g => g.id === s.groupId || (g.members || []).includes(s.username));
        return `
          <div class="hub-project-item" style="padding:10px 14px;background:#181818;border:1px solid #333;margin-bottom:6px;gap:10px">
            <div style="display:flex;align-items:center;gap:10px;flex:1">
              <input type="checkbox" class="chk-online-group-member" value="${this._esc(s.username)}" style="accent-color:#38bdf8;width:15px;height:15px;cursor:pointer" title="Seleccionar alumno para grupo">
              <div>
                <div style="font-size:12.5px;font-weight:700;color:#ffffff">
                  <span style="color:${s.status === 'online' ? '#4ade80' : '#64748b'}">●</span> ${this._esc(s.name)}
                  <span style="font-weight:400;color:#888888;font-size:11px">(@${this._esc(s.username)})</span>
                  ${grp ? `<span style="font-size:10px;background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid #0284c7;padding:2px 6px;border-radius:4px;margin-left:6px">👥 ${this._esc(grp.name)}</span>` : ''}
                </div>
                <div style="font-size:11px;color:#9ca3af;margin-top:2px">
                  Estado: ${s.status === 'online' ? '<span style="color:#4ade80">En línea</span>' : 'Desconectado'} • Nota: <strong style="color:${s.grade !== null && s.grade !== undefined ? '#4ade80' : '#94a3b8'}">${s.grade !== null && s.grade !== undefined ? s.grade + '/20' : 'Pendiente'}</strong>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="hub-btn-open-proj" data-action="observe" data-username="${this._esc(s.username)}" data-name="${this._esc(s.name)}" style="background:#265787;font-size:11px;padding:4px 10px">
                👁 Supervisar
              </button>
              <button class="hub-section-action-btn" data-action="grade" data-username="${this._esc(s.username)}" style="border-color:#22c55e;color:#4ade80;font-size:11px">
                Calificar
              </button>
              <button class="hub-section-action-btn" data-action="delete-student" data-username="${this._esc(s.username)}" style="border-color:#ef4444;color:#ef4444;font-size:11px">
                🗑 Eliminar
              </button>
            </div>
          </div>
        `;
      }).join('') : `
        <div style="text-align:center;padding:22px;background:#141414;border:1px dashed #333;border-radius:6px;color:#888888;font-size:12px">
          No hay estudiantes matriculados en esta aula todavía. Comparte el código <strong>${this._esc(cls.code)}</strong> con tus alumnos.
        </div>
      `;

      const groupsRows = groups.length > 0 ? groups.map(g => `
        <div class="hub-project-item" style="padding:10px 14px;background:#16202c;border:1px solid #28446b;margin-bottom:6px">
          <div>
            <div style="font-size:12.5px;font-weight:700;color:#7ab8f5">👥 ${this._esc(g.name)} (${g.members.length} alumnos)</div>
            <div style="font-size:11px;color:#cbd5e1;margin-top:2px">Integrantes: ${g.members.map(m => '@' + this._esc(m)).join(', ')}</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="hub-btn-open-proj" data-action="observe-group" data-target="${this._esc(g.id)}" data-label="${this._esc(g.name)}" style="background:#0284c7;font-size:11px;padding:5px 10px">
              👁 Revisar Grupo
            </button>
            <button class="hub-section-action-btn" data-action="delete-group" data-group-id="${this._esc(g.id)}" style="border-color:#ef4444;color:#f87171;font-size:11px">
              Disolver
            </button>
          </div>
        </div>
      `).join('') : `<div style="font-size:11.5px;color:#777;padding:10px;text-align:center;background:#141414;border:1px dashed #333;border-radius:6px">Marca 2 o más estudiantes arriba para asignarlos en un equipo colaborativo.</div>`;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:740px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Aulas Virtuales y Observador Docente</h3>
            <button class="suite-modal-close" id="btn-close-teacher-modal">×</button>
          </div>

          <div class="suite-modal-body" style="max-height:76vh;overflow-y:auto;padding:18px 20px;gap:14px">
            <div style="background:#1b2433;border:1px solid #2a4163;border-radius:6px;padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
                <div>
                  <span style="font-size:10.5px;color:#7ab8f5;text-transform:uppercase;font-weight:700">Código de Acceso Online para Alumnos:</span>
                  <div style="font-size:18px;font-weight:800;color:#ffffff;font-family:'JetBrains Mono',monospace" id="teacher-class-code">
                    ${this._esc(cls.code)} — ${this._esc(cls.name)}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="hub-btn-open-proj" id="btn-online-broadcast" style="background:${isBroadcasting ? '#dc2626' : '#0284c7'};font-size:11px;padding:5px 10px">
                    ${isBroadcasting ? '🔴 Detener Clase en Vivo' : '📡 Compartir Mi Pantalla'}
                  </button>
                  <button class="hub-section-action-btn" id="btn-edit-current-class" style="border-color:#38bdf8;color:#38bdf8;font-size:11px;padding:5px 10px">✏️ Editar Nombre</button>
                  <button class="hub-section-action-btn" id="btn-delete-current-class" style="border-color:#ef4444;color:#ef4444;font-size:11px;padding:5px 10px">🗑️ Eliminar Aula</button>
                </div>
              </div>

              <div style="display:flex;gap:8px;align-items:center">
                <select id="teacher-select-classroom" class="auth-input" style="flex:1;background:#0d131d;border-color:#2a4163;color:#f8fafc;padding:7px 10px;font-size:12px">
                  ${classroomOptions}
                </select>
                <button class="hub-btn-open-proj" id="btn-create-new-class" style="font-size:11px;padding:7px 14px;white-space:nowrap">+ Crear Nueva Aula</button>
              </div>
            </div>

            <div class="auth-form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:8px">
                <label class="auth-label" style="margin:0">Estudiantes Matriculados (${(cls.students || []).length})</label>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                  <input type="text" id="input-add-student-username" class="auth-input" placeholder="Agregar @usuario..." style="width:155px;padding:4px 8px;font-size:11.5px">
                  <button class="hub-btn-open-proj" id="btn-add-student-by-username" style="font-size:11px;padding:5px 10px;background:#16a34a">+ Agregar Alumno</button>
                  <input type="text" id="input-new-online-group-name" class="auth-input" placeholder="Nombre del Grupo (ej. Grupo A)" style="width:165px;padding:4px 8px;font-size:11.5px">
                  <button class="hub-btn-open-proj" id="btn-create-online-group" style="font-size:11px;padding:5px 10px;background:#0369a1">👥 Agrupar Seleccionados</button>
                </div>
              </div>
              <div id="teacher-students-container">${studentsRows}</div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Equipos / Grupos de Trabajo del Aula (${groups.length})</label>
              <div>${groupsRows}</div>
            </div>

            <div class="auth-form-group" style="background:#141b26;border:1px solid #26364d;border-radius:6px;padding:12px">
              <label class="auth-label" style="color:#7ab8f5">📋 Tareas y Prácticas Publicadas en el Aula (${(cls.tasks || []).length})</label>
              <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
                <input type="text" id="input-task-title" class="auth-input" placeholder="Título (ej. Práctica VLANs 10 y 20)" style="flex:1;min-width:180px;padding:5px 8px;font-size:11.5px">
                <input type="text" id="input-task-desc" class="auth-input" placeholder="Instrucciones breves para el alumno..." style="flex:2;min-width:200px;padding:5px 8px;font-size:11.5px">
                <button class="hub-btn-open-proj" id="btn-publish-class-task" style="font-size:11px;padding:5px 12px;background:#2563eb">+ Publicar Tarea</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px">
                ${(cls.tasks || []).length > 0 ? (cls.tasks || []).map(t => `
                  <div style="font-size:11.5px;color:#e2e8f0;background:#0f172a;border:1px solid #1e293b;border-radius:4px;padding:6px 10px">
                    <strong>${this._esc(t.title)}</strong> — <span style="color:#94a3b8">${this._esc(t.instructions)}</span>
                  </div>
                `).join('') : '<div style="font-size:11px;color:#64748b">Aún no has publicado tareas en esta aula.</div>'}
              </div>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-teacher-footer">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-teacher-modal').onclick = close;
      modal.querySelector('#btn-close-teacher-footer').onclick = close;

      modal.querySelector('#teacher-select-classroom').onchange = (e) => {
        this.selectedClassIndex = parseInt(e.target.value, 10) || 0;
        this.showTeacherModal();
      };

      modal.querySelector('#btn-online-broadcast').onclick = () => {
        close();
        window.collaborationEngine?.toggleTeacherBroadcast();
      };

      modal.querySelector('#btn-create-new-class').onclick = async () => {
        const val = await window.jaspeModal.prompt('Nombre para la nueva aula virtual:', 'Laboratorio de Redes', 'Nueva Aula Virtual');
        if (val && val.trim()) {
          await this._apiCreateClassroom(val.trim(), user);
          this.selectedClassIndex = Math.max(0, this.classrooms.length);
          this.showTeacherModal();
        }
      };

      modal.querySelector('#btn-edit-current-class').onclick = async () => {
        const newName = await window.jaspeModal.prompt('Nuevo nombre para el aula:', cls.name, 'Renombrar Aula');
        if (newName && newName.trim()) {
          await fetch(`${this.getApiBase()}/api/classrooms/rename`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ classId: cls.id, name: newName.trim() })
          });
          this.showTeacherModal();
        }
      };

      modal.querySelector('#btn-delete-current-class').onclick = async () => {
        if (!(await window.jaspeModal.confirm(`¿Eliminar definitivamente el aula «${cls.name}» (${cls.code})?`, 'Eliminar Aula', true))) return;
        await fetch(`${this.getApiBase()}/api/classrooms/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classId: cls.id })
        });
        this.selectedClassIndex = 0;
        this.showTeacherModal();
      };

      modal.querySelector('#btn-add-student-by-username').onclick = async () => {
        const uname = modal.querySelector('#input-add-student-username').value.trim().replace(/^@+/, '');
        if (!uname) {
          window.app?._showToast('Escribe el @usuario del estudiante.', 'warning');
          return;
        }
        try {
          const resp = await fetch(`${this.getApiBase()}/api/classrooms/add-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ classId: cls.id, username: uname })
          });
          const data = await resp.json();
          if (resp.ok && data.success) {
            window.app?._showToast(`Estudiante @${uname} agregado al aula.`, 'success');
            this.showTeacherModal();
          } else {
            window.app?._showToast(data.message || 'No se pudo agregar al estudiante.', 'error');
          }
        } catch (e) {
          window.app?._showToast('Error de conexión con el servidor.', 'error');
        }
      };

      modal.querySelector('#btn-publish-class-task').onclick = async () => {
        const title = modal.querySelector('#input-task-title').value.trim();
        const instructions = modal.querySelector('#input-task-desc').value.trim();
        if (!title) {
          window.app?._showToast('Escribe un título para la tarea.', 'warning');
          return;
        }
        const resp = await fetch(`${this.getApiBase()}/api/classrooms/tasks/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classId: cls.id, title, instructions })
        });
        if (resp.ok) {
          window.app?._showToast('Tarea publicada para los estudiantes del aula.', 'success');
          this.showTeacherModal();
        }
      };

      modal.querySelector('#btn-create-online-group').onclick = async () => {
        const checked = Array.from(modal.querySelectorAll('.chk-online-group-member:checked')).map(c => c.value);
        if (checked.length < 2) {
          window.app?._showToast('Selecciona al menos 2 alumnos con las casillas para crear un grupo.', 'warning');
          return;
        }
        const gName = modal.querySelector('#input-new-online-group-name').value.trim() || `Grupo ${groups.length + 1}`;
        await fetch(`${this.getApiBase()}/api/classrooms/groups/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isLan: false, classId: cls.id, name: gName, members: checked })
        });
        this.showTeacherModal();
      };

      modal.querySelectorAll('[data-action="delete-group"]').forEach(btn => {
        btn.onclick = async () => {
          await fetch(`${this.getApiBase()}/api/classrooms/groups/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: false, classId: cls.id, groupId: btn.dataset.groupId })
          });
          this.showTeacherModal();
        };
      });

      modal.querySelectorAll('[data-action="observe"]').forEach(btn => {
        btn.onclick = () => {
          close();
          this.startObservingStudent(btn.dataset.username, `@${btn.dataset.username} (${btn.dataset.name})`);
        };
      });

      modal.querySelectorAll('[data-action="observe-group"]').forEach(btn => {
        btn.onclick = () => {
          close();
          this.startObservingStudent(btn.dataset.target, btn.dataset.label);
        };
      });

      modal.querySelectorAll('[data-action="grade"]').forEach(btn => {
        btn.onclick = () => {
          const uname = btn.dataset.username;
          const st = (cls.students || []).find(s => s.username === uname);
          if (st) {
            this.openGradingDialog({
              isLan: false,
              classId: cls.id,
              username: st.username,
              name: st.name,
              grade: st.grade,
              feedback: st.feedback || ''
            });
          }
        };
      });

      modal.querySelectorAll('[data-action="delete-student"]').forEach(btn => {
        btn.onclick = async () => {
          const uname = btn.dataset.username;
          if (!(await window.jaspeModal.confirm(`¿Eliminar al estudiante @${uname} de esta aula?`, 'Eliminar Estudiante', true))) return;
          await fetch(`${this.getApiBase()}/api/classrooms/remove-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: false, classId: cls.id, studentUsername: uname })
          });
          this.showTeacherModal();
        };
      });
    }

    async _apiCreateClassroom(name, user) {
      const resp = await fetch(`${this.getApiBase()}/api/classrooms/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, teacher: user.username, teacherName: user.fullName })
      });
      if (resp.ok) {
        const data = await resp.json();
        window.app?._showToast(`Aula «${data.classroom.name}» creada con código ${data.classroom.code}.`, 'success');
      }
    }

    /* ------------------------------------------------------------------------
       2. REAL-TIME READ-ONLY SUPERVISION (TEACHER OBSERVES STUDENT OR GROUP)
       ------------------------------------------------------------------------ */
    startObservingStudent(targetKey, displayLabel = null) {
      if (!targetKey) return;

      // Backup teacher's own canvas topology once before entering supervision
      if (!this.isObservingStudent && window.collaborationEngine) {
        this._teacherSavedTopology = window.collaborationEngine.serializeCurrentTopology();
      }

      this.isObservingStudent = true;
      this.observedTargetKey = targetKey;
      this.observedLabel = displayLabel || targetKey;

      if (window.homeHub) window.homeHub.hide();

      // Clear canvas while awaiting live target topology & enforce strict Read-Only mode
      if (window.app && window.app.engine) {
        window.app.engine.nodes.clear();
        window.app.engine.links = [];
        window.app.engine.packetQueue = [];
        if (window.app.canvasRenderer) {
          window.app.canvasRenderer.isReadOnly = true;
          window.app.canvasRenderer.cancelCableMode?.();
          window.app.canvasRenderer.render();
        }
        window.app.updateSceneStats?.();
      }

      // Subscribe to live student/group topology stream via WebSocket
      window.collaborationEngine?.sendRaw({
        type: 'REQUEST_SUPERVISE_TARGET',
        targetKey
      });

      let banner = document.getElementById('observer-mode-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'observer-mode-banner';
        banner.style.cssText = 'position:fixed;top:36px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.96);border:1.5px solid #38bdf8;color:#ffffff;padding:8px 18px;border-radius:24px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:12px;z-index:99999;box-shadow:0 8px 30px rgba(0,0,0,0.8);backdrop-filter:blur(8px)';
        document.body.appendChild(banner);
      }

      banner.innerHTML = `
        <span style="color:#38bdf8">👁 SUPERVISIÓN EN VIVO (SOLO LECTURA):</span>
        <span><strong>${this._esc(this.observedLabel)}</strong></span>
        <span id="observer-live-activity" style="font-size:11px;color:#4ade80;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.35);padding:2px 8px;border-radius:10px">🟢 Conectado</span>
        <button id="btn-observer-run-ping" style="background:#0284c7;color:#fff;border:none;border-radius:4px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer">
          ⚡ Probar Conectividad (Ping)
        </button>
        <button id="btn-exit-observer" style="background:#ef4444;color:#fff;border:none;border-radius:4px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer">
          ✕ Salir de Supervisión
        </button>
      `;

      banner.querySelector('#btn-observer-run-ping').onclick = () => this.runSecretTeacherTest();
      banner.querySelector('#btn-exit-observer').onclick = () => this.exitSupervisionCleanly();
    }

    onStudentActivityReceived(action, actorName) {
      if (!this.isObservingStudent) return;
      const badge = document.getElementById('observer-live-activity');
      if (badge && action) {
        badge.textContent = `🟢 ${actorName ? actorName + ': ' : ''}${action}`;
      }
    }

    onSupervisedTopologyReceived(topology) {
      if (!this.isObservingStudent) return;
      if (topology && window.collaborationEngine) {
        window.collaborationEngine.applyRemoteTopologySilently(topology);
      }
    }

    exitSupervisionCleanly(skipRestore = false) {
      if (!this.isObservingStudent) return;
      document.getElementById('observer-mode-banner')?.remove();
      this.isObservingStudent = false;
      this.observedTargetKey = null;
      this.observedLabel = null;

      window.collaborationEngine?.sendRaw({ type: 'STOP_SUPERVISING' });

      if (window.app && window.app.canvasRenderer) {
        window.app.canvasRenderer.isReadOnly = false;
      }

      if (!skipRestore && this._teacherSavedTopology !== null && window.collaborationEngine) {
        window.collaborationEngine.applyRemoteTopologySilently(this._teacherSavedTopology);
      }
      this._teacherSavedTopology = null;
    }

    runSecretTeacherTest() {
      if (!window.app || !window.app.engine) return;
      const nodes = Array.from(window.app.engine.nodes.values());
      const hostsWithIp = nodes.filter(n => Object.values(n.interfaces || {}).some(i => i.ip && i.ip !== '0.0.0.0'));
      if (hostsWithIp.length >= 2) {
        const src = hostsWithIp[0];
        const dstIp = Object.values(hostsWithIp[1].interfaces || {}).find(i => i.ip && i.ip !== '0.0.0.0')?.ip;
        if (dstIp && window.app.engine.startPing) {
          window.app.engine.startPing(src.id, dstIp);
          window.app._showToast?.(`⚡ Prueba diagnóstica local ejecutada (${src.name} → ${dstIp}). El alumno no recibe alertas.`, 'success');
          return;
        }
      }
      window.app._showToast?.(`Inspección diagnóstica: ${nodes.length} equipos y ${window.app.engine.links.length} enlaces presentes en la topología supervisada.`, 'info');
    }

    /* ------------------------------------------------------------------------
       3. GRADEBOOK & GRADING DIALOG (Supports Assign, Edit, Reset/Delete Grade & CSV)
       ------------------------------------------------------------------------ */
    async showGradebookModal() {
      const user = window.authManager?.getCurrentUser();
      if (!user) return;
      const isLan = Boolean(user.isLanMode);

      let modal = document.getElementById('modal-gradebook-dashboard');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-gradebook-dashboard';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      let studentsList = [];
      let activeClassTitle = 'Laboratorio Red Local LAN';
      let currentClassId = null;

      if (isLan) {
        try {
          const resp = await fetch(`${this.getApiBase()}/api/classrooms?isLan=true`);
          if (resp.ok) {
            const data = await resp.json();
            const mySid = window.authManager?.getStationId();
            const liveStudents = (data.lanStations || []).filter(s => !s.isMaster && s.stationId !== mySid);
            const gradesMap = data.lanGrades || {};

            const merged = new Map();
            liveStudents.forEach(s => {
              const g = gradesMap[s.username] || {};
              merged.set(s.username, {
                username: s.username,
                name: s.name,
                status: 'online',
                grade: g.grade !== undefined ? g.grade : null,
                feedback: g.feedback || ''
              });
            });
            Object.values(gradesMap).forEach(g => {
              if (!merged.has(g.username)) {
                merged.set(g.username, {
                  username: g.username,
                  name: g.name || g.username,
                  status: 'offline',
                  grade: g.grade,
                  feedback: g.feedback || ''
                });
              }
            });
            studentsList = Array.from(merged.values());
          }
        } catch (e) { }
      } else {
        try {
          const resp = await fetch(`${this.getApiBase()}/api/classrooms?username=${encodeURIComponent(user.username)}&role=docente&isLan=false`);
          if (resp.ok) {
            const data = await resp.json();
            this.classrooms = data.classrooms || [];
          }
        } catch (e) { }
        if (this.selectedClassIndex >= this.classrooms.length) this.selectedClassIndex = 0;
        const cls = this.classrooms[this.selectedClassIndex] || null;
        if (cls) {
          activeClassTitle = `${cls.name} (${cls.code})`;
          currentClassId = cls.id;
          studentsList = cls.students || [];
        } else {
          activeClassTitle = 'Sin aulas creadas';
        }
      }

      const gradedStudents = studentsList.filter(s => s.grade !== null && s.grade !== undefined);
      const avgText = gradedStudents.length > 0
        ? (gradedStudents.reduce((acc, s) => acc + Number(s.grade), 0) / gradedStudents.length).toFixed(1) + ' / 20'
        : '—';

      const tableRows = studentsList.length > 0 ? studentsList.map(s => `
        <tr style="border-bottom:1px solid #2d2d2d">
          <td style="padding:10px 12px;font-size:12.5px;font-weight:600;color:#ffffff">
            ${this._esc(s.name)} <span style="font-size:11px;color:#888888;font-weight:400">(@${this._esc(s.username)})</span>
          </td>
          <td style="padding:10px 12px;font-size:11.5px;color:${s.status === 'online' ? '#4ade80' : '#94a3b8'}">
            ● ${s.status === 'online' ? 'Conectado' : 'Desconectado'}
          </td>
          <td style="padding:10px 12px;font-size:13px;font-weight:800;color:${s.grade !== null && s.grade !== undefined ? (s.grade >= 10 ? '#4ade80' : '#ef4444') : '#888888'}">
            ${s.grade !== null && s.grade !== undefined ? s.grade + ' / 20' : 'Pendiente'}
          </td>
          <td style="padding:10px 12px;font-size:11px;color:#aaaaaa;max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${this._esc(s.feedback || 'Sin observaciones')}
          </td>
          <td style="padding:10px 12px;text-align:right;white-space:nowrap">
            <button class="hub-btn-open-proj" data-action="gb-grade" data-username="${this._esc(s.username)}" style="font-size:11px;padding:4px 8px;background:#22c55e">
              Calificar
            </button>
            ${s.grade !== null && s.grade !== undefined ? `
              <button class="hub-section-action-btn" data-action="gb-reset-grade" data-username="${this._esc(s.username)}" style="font-size:11px;padding:4px 8px;border-color:#f59e0b;color:#fbbf24;margin-left:4px">
                Borrar Nota
              </button>
            ` : ''}
            <button class="hub-section-action-btn" data-action="gb-remove-student" data-username="${this._esc(s.username)}" style="font-size:11px;padding:4px 8px;border-color:#ef4444;color:#ef4444;margin-left:4px" title="Eliminar estudiante">
              🗑
            </button>
          </td>
        </tr>
      `).join('') : `
        <tr>
          <td colspan="5" style="text-align:center;padding:28px 12px;color:#888888;font-size:12px">
            No hay estudiantes registrados para calificar todavía.
          </td>
        </tr>
      `;

      const classSelectorHtml = (!isLan && this.classrooms.length > 1) ? `
        <div style="margin-bottom:14px">
          <select id="gb-select-classroom" class="auth-input" style="font-size:12px">
            ${this.classrooms.map((c, idx) => `<option value="${idx}" ${idx === this.selectedClassIndex ? 'selected' : ''}>${this._esc(c.name)} (${this._esc(c.code)})</option>`).join('')}
          </select>
        </div>
      ` : '';

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:740px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Tablero de Calificaciones y Evaluación</h3>
            <button class="suite-modal-close" id="btn-close-gradebook-modal">×</button>
          </div>

          <div class="suite-modal-body" style="padding:20px">
            ${classSelectorHtml}
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px">
              <div style="background:#181818;border:1px solid #333;border-radius:6px;padding:12px">
                <span style="font-size:10.5px;color:#888;text-transform:uppercase;font-weight:700">Alumnos Evaluados</span>
                <div style="font-size:18px;font-weight:800;color:#ffffff;margin-top:2px">${gradedStudents.length} / ${studentsList.length}</div>
              </div>
              <div style="background:#181818;border:1px solid #333;border-radius:6px;padding:12px">
                <span style="font-size:10.5px;color:#888;text-transform:uppercase;font-weight:700">Promedio Real</span>
                <div style="font-size:18px;font-weight:800;color:#4ade80;margin-top:2px">${avgText}</div>
              </div>
              <div style="background:#181818;border:1px solid #333;border-radius:6px;padding:12px">
                <span style="font-size:10.5px;color:#888;text-transform:uppercase;font-weight:700">Entorno Activo</span>
                <div style="font-size:12.5px;font-weight:700;color:#7ab8f5;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this._esc(activeClassTitle)}</div>
              </div>
            </div>

            <div style="background:#181818;border:1px solid #333;border-radius:6px;overflow-x:auto">
              <table style="width:100%;border-collapse:collapse;text-align:left">
                <thead>
                  <tr style="background:#222;border-bottom:1px solid #333;font-size:11px;color:#999;text-transform:uppercase">
                    <th style="padding:8px 12px">Estudiante</th>
                    <th style="padding:8px 12px">Estado</th>
                    <th style="padding:8px 12px">Calificación</th>
                    <th style="padding:8px 12px">Observaciones</th>
                    <th style="padding:8px 12px;text-align:right">Acciones</th>
                  </tr>
                </thead>
                <tbody>${tableRows}</tbody>
              </table>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-gradebook-footer">Cerrar</button>
            <button class="hub-btn-open-proj" id="btn-export-grades-csv">Exportar Acta CSV</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-gradebook-modal').onclick = close;
      modal.querySelector('#btn-close-gradebook-footer').onclick = close;

      const selCls = modal.querySelector('#gb-select-classroom');
      if (selCls) {
        selCls.onchange = (e) => {
          this.selectedClassIndex = parseInt(e.target.value, 10) || 0;
          this.showGradebookModal();
        };
      }

      modal.querySelectorAll('[data-action="gb-grade"]').forEach(btn => {
        btn.onclick = () => {
          const st = studentsList.find(x => x.username === btn.dataset.username);
          if (st) {
            this.openGradingDialog({
              isLan,
              classId: currentClassId,
              username: st.username,
              name: st.name,
              grade: st.grade,
              feedback: st.feedback || ''
            });
          }
        };
      });

      modal.querySelectorAll('[data-action="gb-reset-grade"]').forEach(btn => {
        btn.onclick = async () => {
          const uname = btn.dataset.username;
          if (!(await window.jaspeModal.confirm(`¿Borrar la calificación de @${uname} y dejarla como Pendiente?`, 'Restablecer Calificación', true))) return;
          await fetch(`${this.getApiBase()}/api/classrooms/grade`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan, classId: currentClassId, studentUsername: uname, reset: true })
          });
          this.showGradebookModal();
        };
      });

      modal.querySelectorAll('[data-action="gb-remove-student"]').forEach(btn => {
        btn.onclick = async () => {
          const uname = btn.dataset.username;
          if (!(await window.jaspeModal.confirm(`¿Eliminar a @${uname} del aula y del registro?`, 'Eliminar Estudiante', true))) return;
          await fetch(`${this.getApiBase()}/api/classrooms/remove-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan, classId: currentClassId, studentUsername: uname })
          });
          this.showGradebookModal();
        };
      });

      modal.querySelector('#btn-export-grades-csv').onclick = () => {
        const csvLines = ['Estudiante,Usuario,Estado,Calificacion,Observaciones'];
        studentsList.forEach(s => {
          const g = (s.grade !== null && s.grade !== undefined) ? s.grade : 'Pendiente';
          const fb = String(s.feedback || '').replace(/"/g, '""');
          csvLines.push(`"${s.name}","@${s.username}","${s.status}","${g}","${fb}"`);
        });
        if (typeof ExportImportManager !== 'undefined' && ExportImportManager.downloadFile) {
          ExportImportManager.downloadFile('acta_calificaciones_jaspe.csv', csvLines.join('\n'), 'text/csv');
        }
        window.app?._showToast('Acta de calificaciones exportada en CSV.', 'success');
      };
    }

    openGradingDialog({ isLan, classId, username, name, grade, feedback }) {
      let modal = document.getElementById('modal-grading-dialog');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-grading-dialog';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:440px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Calificar a ${this._esc(name)} (@${this._esc(username)})</h3>
            <button class="suite-modal-close" id="btn-close-grading">×</button>
          </div>
          <div class="suite-modal-body">
            <div class="auth-form-group">
              <label class="auth-label">Calificación Numérica (0 a 20)</label>
              <input type="number" id="input-student-grade" class="auth-input" min="0" max="20" step="0.5" value="${grade !== null && grade !== undefined ? grade : ''}" placeholder="Ej. 18">
            </div>
            <div class="auth-form-group">
              <label class="auth-label">Retroalimentación Pedagógica</label>
              <textarea id="input-student-feedback" class="auth-input" style="min-height:80px;resize:vertical" placeholder="Escribe observaciones reales sobre la topología del estudiante...">${this._esc(feedback || '')}</textarea>
            </div>
          </div>
          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-cancel-grading">Cancelar</button>
            <button class="hub-btn-open-proj" id="btn-submit-grading">Guardar Calificación</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-grading').onclick = close;
      modal.querySelector('#btn-cancel-grading').onclick = close;
      modal.querySelector('#btn-submit-grading').onclick = async () => {
        const val = parseFloat(modal.querySelector('#input-student-grade').value);
        const fb = modal.querySelector('#input-student-feedback').value.trim();
        if (isNaN(val) || val < 0 || val > 20) {
          window.app?._showToast('Ingresa una calificación válida entre 0 y 20.', 'warning');
          return;
        }
        await fetch(`${this.getApiBase()}/api/classrooms/grade`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isLan,
            classId,
            studentUsername: username,
            studentName: name,
            grade: val,
            feedback: fb
          })
        });
        close();
        this.refreshOpenModals();
        window.app?._showToast(`Nota ${val}/20 guardada para @${username}.`, 'success');
      };
    }

    /* ------------------------------------------------------------------------
       4. STUDENT: MIS AULAS Y TAREAS (LAN Direct Teamwork vs Online Join Code)
       ------------------------------------------------------------------------ */
    showStudentJoinModal() {
      return this.showStudentClassroomModal();
    }

    async showStudentClassroomModal() {
      const user = window.authManager?.getCurrentUser();
      if (!user) return;

      let modal = document.getElementById('modal-classroom-student');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-classroom-student';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      if (user.isLanMode) {
        await this._renderStudentLanModal(modal, user);
      } else {
        await this._renderStudentOnlineModal(modal, user);
      }
    }

    async _renderStudentLanModal(modal, user) {
      let lanStations = [];
      let lanGroups = [];
      let lanMaster = { claimed: false };

      try {
        const resp = await fetch(`${this.getApiBase()}/api/classrooms?isLan=true`);
        if (resp.ok) {
          const data = await resp.json();
          lanStations = data.lanStations || [];
          lanGroups = data.lanGroups || [];
          lanMaster = data.lanMaster || { claimed: false };
        }
      } catch (e) { }

      const mySid = window.authManager?.getStationId();
      const myGroup = lanGroups.find(g => g.members.includes(mySid) || g.members.includes(user.username));
      const peerStations = lanStations.filter(s => !s.isMaster && s.stationId !== mySid);

      const peersHtml = peerStations.length > 0 ? peerStations.map(p => `
        <div class="hub-project-item" style="padding:10px 14px;background:#181818;border:1px solid #333;margin-bottom:6px">
          <div style="display:flex;align-items:center;gap:10px">
            <input type="checkbox" class="chk-peer-lan" value="${this._esc(p.stationId)}" style="accent-color:#22c55e;width:15px;height:15px;cursor:pointer">
            <div>
              <div style="font-size:12.5px;font-weight:700;color:#ffffff">
                <span style="color:#4ade80">●</span> ${this._esc(p.name)} <span style="font-size:11px;color:#888">(${this._esc(p.ip)})</span>
              </div>
              <div style="font-size:10.5px;color:#9ca3af">${p.groupName ? 'En ' + this._esc(p.groupName) : 'Disponible en red local'}</div>
            </div>
          </div>
        </div>
      `).join('') : `
        <div style="text-align:center;padding:18px;background:#141414;border:1px dashed #333;border-radius:6px;color:#888;font-size:12px">
          No hay otras computadoras de compañeros conectadas en la red local actualmente.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:620px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Mis Aulas y Trabajo en Equipo — Red Local LAN</h3>
            <button class="suite-modal-close" id="btn-close-std-cls">×</button>
          </div>

          <div class="suite-modal-body" style="gap:14px">
            <div style="background:#14221a;border:1px solid #22543d;border-radius:6px;padding:12px 14px">
              <div style="font-size:12px;font-weight:700;color:#4ade80">
                ${lanMaster.claimed ? `● Vinculado automáticamente con ${this._esc(lanMaster.masterName || 'Estación Máster Docente')}` : '○ Esperando conexión de la Estación Máster del Docente'}
              </div>
              <div style="display:flex;gap:8px;margin-top:10px;align-items:center">
                <input type="text" id="input-lan-student-fullname" class="auth-input" value="${this._esc(user.fullName)}" placeholder="Tu Nombre y Apellido para el Docente" style="font-size:12px">
                <button class="hub-section-action-btn" id="btn-save-lan-student-name" style="border-color:#22c55e;color:#4ade80;white-space:nowrap;padding:7px 12px">Actualizar Nombre</button>
              </div>
            </div>

            ${myGroup ? `
            <div style="background:#16202c;border:1px solid #38bdf8;border-radius:6px;padding:14px;display:flex;justify-content:space-between;align-items:center;gap:12px">
              <div>
                <span style="font-size:10.5px;color:#38bdf8;font-weight:700;text-transform:uppercase">Tu Equipo de Laboratorio Activo</span>
                <div style="font-size:14px;font-weight:700;color:#ffffff;margin-top:2px">👥 ${this._esc(myGroup.name)} (${myGroup.members.length} estaciones)</div>
              </div>
              <button class="hub-btn-open-proj" id="btn-open-my-lan-group" style="background:#0284c7">Entrar al Proyecto Grupal</button>
            </div>
            ` : ''}

            <div class="auth-form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <label class="auth-label" style="margin:0">Conectar Directamente con Compañeros en LAN (${peerStations.length})</label>
                ${peerStations.length > 0 ? `<button class="hub-btn-open-proj" id="btn-pair-with-lan-peers" style="font-size:11px;padding:4px 10px">Trabajar Juntos</button>` : ''}
              </div>
              <div>${peersHtml}</div>
            </div>
          </div>

          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-std-cls-ft">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-std-cls').onclick = close;
      modal.querySelector('#btn-close-std-cls-ft').onclick = close;
      const btnRefresh = modal.querySelector('#btn-refresh-std-cls');
      if (btnRefresh) btnRefresh.onclick = () => this.showStudentClassroomModal();
      modal.querySelectorAll('[data-action="practice-task-canvas"]').forEach(btn => {
        btn.onclick = () => {
          close();
          window.homeHub?.hide?.();
          window.app?._showToast('Lienzo listo para realizar la tarea asignada.', 'info');
        };
      });
      modal.querySelectorAll('[data-action="enter-live-broadcast"]').forEach(btn => {
        btn.onclick = () => {
          close();
          window.homeHub?.hide?.();
          window.collaborationEngine?.sendRaw({
            type: 'REQUEST_JOIN_ACTIVE_BROADCAST',
            classId: btn.dataset.classId || null
          });
        };
      });

      modal.querySelector('#btn-save-lan-student-name').onclick = () => {
        const newName = modal.querySelector('#input-lan-student-fullname').value.trim();
        if (!newName) return;
        const sid = window.authManager.getStationId();
        try { localStorage.setItem('jaspe_lan_student_name_' + sid, newName); } catch (e) { }
        window.authManager.saveSession(Object.assign({}, user, { fullName: newName }));
        window.collaborationEngine?.sendHello();
        window.homeHub?.render();
        window.app?._showToast('Nombre de estudiante actualizado en la red del laboratorio.', 'success');
      };

      const btnOpenGrp = modal.querySelector('#btn-open-my-lan-group');
      if (btnOpenGrp && myGroup) {
        btnOpenGrp.onclick = () => {
          close();
          window.collaborationEngine?.enterWorkGroupSpace(myGroup, true);
        };
      }

      const btnPairPeers = modal.querySelector('#btn-pair-with-lan-peers');
      if (btnPairPeers) {
        btnPairPeers.onclick = async () => {
          const selected = Array.from(modal.querySelectorAll('.chk-peer-lan:checked')).map(c => c.value);
          if (selected.length === 0) {
            window.app?._showToast('Marca al menos a un compañero de la lista para trabajar juntos.', 'warning');
            return;
          }
          const members = [mySid, ...selected];
          const resp = await fetch(`${this.getApiBase()}/api/classrooms/groups/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: true, name: `Equipo de ${user.fullName}`, members })
          });
          if (resp.ok) {
            const data = await resp.json();
            close();
            window.collaborationEngine?.enterWorkGroupSpace(data.group, true);
            window.app?._showToast('Conectado en equipo con tus compañeros de laboratorio.', 'success');
          }
        };
      }
    }

    async _renderStudentOnlineModal(modal, user) {
      let enrolledClasses = [];
      try {
        const resp = await fetch(`${this.getApiBase()}/api/classrooms?username=${encodeURIComponent(user.username)}&role=estudiante&isLan=false`);
        if (resp.ok) {
          const data = await resp.json();
          enrolledClasses = data.classrooms || [];
        }
      } catch (e) { }

      const classesHtml = enrolledClasses.length > 0 ? enrolledClasses.map(c => {
        const myGroup = (c.groups || []).find(g => (g.members || []).includes(user.username));
        const allStudents = Array.isArray(c.students) ? c.students : [];
        const allGroups = Array.isArray(c.groups) ? c.groups : [];
        const myRec = allStudents.find(s => s.username === user.username) || {};
        const tasks = Array.isArray(c.tasks) ? c.tasks : [];

        const teacherStatusBadge = c.teacherBroadcasting
          ? `<span style="font-size:10.5px;background:rgba(239,68,68,0.18);color:#fca5a5;border:1px solid #ef4444;padding:2px 8px;border-radius:10px;font-weight:700">📡 Transmitiendo Clase en Vivo</span>`
          : (c.teacherOnline
            ? `<span style="font-size:10.5px;background:rgba(34,197,94,0.14);color:#4ade80;border:1px solid rgba(34,197,94,0.4);padding:2px 8px;border-radius:10px">🟢 Docente en línea</span>`
            : `<span style="font-size:10.5px;background:#1f2937;color:#94a3b8;border:1px solid #334155;padding:2px 8px;border-radius:10px">⚪ Docente desconectado</span>`);

        const classmatesHtml = allStudents.length > 0 ? `
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid #262626">
            <div style="font-size:11px;font-weight:700;color:#7ab8f5;margin-bottom:6px">👥 Compañeros del Aula (${allStudents.length})</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;max-height:150px;overflow-y:auto">
              ${allStudents.map(st => {
                const stGrp = allGroups.find(g => (g.members || []).includes(st.username));
                const isMe = st.username === user.username;
                const isOnline = st.status === 'online';
                return `
                  <div style="background:${isMe ? '#172536' : '#12151c'};border:1px solid ${isMe ? '#2563eb' : '#262b36'};border-radius:5px;padding:6px 9px;display:flex;align-items:center;justify-content:space-between;gap:6px">
                    <div style="min-width:0">
                      <div style="font-size:11.5px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                        <span style="color:${isOnline ? '#4ade80' : '#64748b'}">●</span> ${this._esc(st.name || st.username)} ${isMe ? '<span style="color:#60a5fa;font-size:10px">(Tú)</span>' : ''}
                      </div>
                      <div style="font-size:10px;color:#94a3b8">@${this._esc(st.username)}${stGrp ? ` • <span style="color:#38bdf8">${this._esc(stGrp.name)}</span>` : ' • Individual'}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : '';

        const groupsSummaryHtml = allGroups.length > 0 ? `
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid #262626">
            <div style="font-size:11px;font-weight:700;color:#38bdf8;margin-bottom:6px">🧩 Equipos / Grupos del Aula (${allGroups.length})</div>
            <div style="display:flex;flex-direction:column;gap:5px">
              ${allGroups.map(g => {
                const isMine = (g.members || []).includes(user.username);
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:${isMine ? '#132436' : '#11141a'};border:1px solid ${isMine ? '#0284c7' : '#262b36'};border-radius:5px;padding:6px 10px">
                    <div>
                      <div style="font-size:11.5px;font-weight:700;color:${isMine ? '#7dd3fc' : '#e2e8f0'}">${this._esc(g.name)} ${isMine ? '(Tu Equipo)' : ''}</div>
                      <div style="font-size:10px;color:#94a3b8">Integrantes: ${(g.members || []).map(m => '@' + this._esc(m)).join(', ')}</div>
                    </div>
                    ${isMine ? `<button class="hub-btn-open-proj" data-action="enter-online-group" data-class-id="${this._esc(c.id)}" data-group-id="${this._esc(g.id)}" style="background:#0284c7;font-size:10.5px;padding:4px 10px;white-space:nowrap">Trabajar con mi Grupo</button>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : '';

        const tasksHtml = `
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid #262626">
            <div style="font-size:11px;font-weight:700;color:#fbbf24;margin-bottom:6px">📋 Tareas y Prácticas del Aula (${tasks.length})</div>
            ${tasks.length > 0 ? tasks.map(t => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#111827;border:1px solid #1e293b;border-radius:5px;padding:7px 10px;margin-bottom:5px">
                <div>
                  <div style="font-size:11.5px;font-weight:700;color:#f8fafc">${this._esc(t.title)}</div>
                  <div style="font-size:10.5px;color:#94a3b8;margin-top:2px">${this._esc(t.instructions)}</div>
                </div>
                <button class="hub-btn-open-proj" data-action="practice-task-canvas" style="background:#16a34a;font-size:10.5px;padding:4px 10px;white-space:nowrap">Ir al Lienzo</button>
              </div>
            `).join('') : `<div style="font-size:11px;color:#64748b">El docente aún no ha publicado tareas en esta aula.</div>`}
          </div>
        `;

        return `
          <div class="hub-project-item" style="flex-direction:column;align-items:stretch;padding:14px 16px;background:#181818;border:1px solid #333;border-radius:8px;margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <span style="font-size:14px;font-weight:800;color:#ffffff">${this._esc(c.name)}</span>
                  <span style="font-family:monospace;font-size:11px;color:#7ab8f5;background:#111827;padding:2px 6px;border-radius:4px;border:1px solid #1e3a5f">${this._esc(c.code)}</span>
                  ${teacherStatusBadge}
                </div>
                <div style="font-size:11.5px;color:#cbd5e1;margin-top:5px">
                  Docente: <strong>${this._esc(c.teacherName || c.teacher)}</strong> (@${this._esc(c.teacher)}) • Tu calificación: <strong style="color:${myRec.grade !== null && myRec.grade !== undefined ? '#4ade80' : '#94a3b8'}">${myRec.grade !== null && myRec.grade !== undefined ? myRec.grade + '/20' : 'Pendiente'}</strong>
                </div>
                ${myRec.feedback ? `<div style="font-size:11px;color:#bae6fd;margin-top:3px">💬 Comentario del docente: <em>${this._esc(myRec.feedback)}</em></div>` : ''}
                ${!myGroup ? `<div style="font-size:11px;color:#94a3b8;margin-top:3px">Modalidad actual: Trabajo Individual</div>` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${c.teacherBroadcasting ? `<button class="hub-btn-open-proj" data-action="enter-live-broadcast" data-class-id="${this._esc(c.id)}" style="background:#dc2626;font-size:11px;padding:5px 10px">📺 Entrar a Clase en Vivo</button>` : ''}
                ${myGroup ? `<button class="hub-btn-open-proj" data-action="enter-online-group" data-class-id="${this._esc(c.id)}" data-group-id="${this._esc(myGroup.id)}" style="background:#0284c7;font-size:11px;padding:5px 10px">Trabajar con mi Grupo</button>` : ''}
                <button class="hub-section-action-btn" data-action="leave-online-class" data-class-id="${this._esc(c.id)}" style="border-color:#ef4444;color:#f87171;font-size:11px">Salir</button>
              </div>
            </div>
            ${classmatesHtml}
            ${groupsSummaryHtml}
            ${tasksHtml}
          </div>
        `;
      }).join('') : `
        <div style="text-align:center;padding:22px;background:#141414;border:1px dashed #333;border-radius:6px;color:#888;font-size:12px">
          Todavía no estás inscrito en ningún aula virtual. Ingresa arriba el código proporcionado por tu docente.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:740px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Mis Aulas Virtuales, Compañeros y Equipos</h3>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="hub-section-action-btn" id="btn-refresh-std-cls" style="font-size:11px;padding:3px 10px">↻ Actualizar</button>
              <button class="suite-modal-close" id="btn-close-std-cls">×</button>
            </div>
          </div>
          <div class="suite-modal-body" style="gap:14px;max-height:76vh;overflow-y:auto">
            <div class="auth-form-group">
              <label class="auth-label">Unirse a un Aula Virtual mediante Código del Docente</label>
              <div style="display:flex;gap:8px">
                <input type="text" id="input-join-class-code" class="auth-input" placeholder="Ej. AULA-4821" style="font-family:monospace">
                <button class="hub-btn-open-proj" id="btn-submit-join-cls" style="white-space:nowrap;padding:0 16px">Unirse al Aula</button>
              </div>
              <div id="join-class-feedback" style="display:none;font-size:11.5px;margin-top:4px"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label">Mis Aulas Inscritas (${enrolledClasses.length})</label>
              <div>${classesHtml}</div>
            </div>
          </div>
          <div class="suite-modal-footer">
            <button class="hub-section-action-btn" id="btn-close-std-cls-ft">Cerrar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-std-cls').onclick = close;
      modal.querySelector('#btn-close-std-cls-ft').onclick = close;
      const btnRefresh = modal.querySelector('#btn-refresh-std-cls');
      if (btnRefresh) btnRefresh.onclick = () => this.showStudentClassroomModal();
      modal.querySelectorAll('[data-action="practice-task-canvas"]').forEach(btn => {
        btn.onclick = () => {
          close();
          window.homeHub?.hide?.();
          window.app?._showToast('Lienzo listo para realizar la tarea asignada.', 'info');
        };
      });
      modal.querySelectorAll('[data-action="enter-live-broadcast"]').forEach(btn => {
        btn.onclick = () => {
          close();
          window.homeHub?.hide?.();
          window.collaborationEngine?.sendRaw({
            type: 'REQUEST_JOIN_ACTIVE_BROADCAST',
            classId: btn.dataset.classId || null
          });
        };
      });

      modal.querySelector('#btn-submit-join-cls').onclick = async () => {
        const code = modal.querySelector('#input-join-class-code').value.trim().toUpperCase();
        const fb = modal.querySelector('#join-class-feedback');
        if (!code) return;
        const resp = await fetch(`${this.getApiBase()}/api/classrooms/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, username: user.username, fullName: user.fullName })
        });
        const data = await resp.json();
        if (resp.ok && data.success) {
          window.app?._showToast(`Inscrito correctamente en «${data.classroom.name}».`, 'success');
          this.showStudentClassroomModal();
        } else {
          fb.style.display = 'block';
          fb.style.color = '#ef4444';
          fb.textContent = data.message || 'Código no encontrado.';
        }
      };

      modal.querySelectorAll('[data-action="enter-online-group"]').forEach(btn => {
        btn.onclick = () => {
          const cls = enrolledClasses.find(c => c.id === btn.dataset.classId);
          const grp = cls && (cls.groups || []).find(g => g.id === btn.dataset.groupId);
          if (grp) {
            close();
            window.collaborationEngine?.enterWorkGroupSpace(grp, true);
          }
        };
      });

      modal.querySelectorAll('[data-action="leave-online-class"]').forEach(btn => {
        btn.onclick = async () => {
          await fetch(`${this.getApiBase()}/api/classrooms/remove-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isLan: false, classId: btn.dataset.classId, studentUsername: user.username })
          });
          this.showStudentClassroomModal();
        };
      });
    }

    /* ------------------------------------------------------------------------
       5. STUDENT: MIS CALIFICACIONES Y FEEDBACK (Zero Crash, Zero Fake Status)
       ------------------------------------------------------------------------ */
    async showStudentGradesModal() {
      const user = window.authManager?.getCurrentUser();
      if (!user) return;

      let records = [];
      if (user.isLanMode) {
        try {
          const resp = await fetch(`${this.getApiBase()}/api/classrooms?isLan=true`);
          if (resp.ok) {
            const data = await resp.json();
            const g = (data.lanGrades || {})[user.username] || (data.lanGrades || {})[window.authManager.getStationId()];
            records.push({
              title: 'Evaluación de Laboratorio Red Local LAN',
              grade: g && g.grade !== undefined ? g.grade : null,
              feedback: g ? g.feedback : null
            });
          }
        } catch (e) { }
      } else {
        try {
          const resp = await fetch(`${this.getApiBase()}/api/classrooms?username=${encodeURIComponent(user.username)}&role=estudiante&isLan=false`);
          if (resp.ok) {
            const data = await resp.json();
            (data.classrooms || []).forEach(c => {
              const me = (c.students || []).find(s => s.username === user.username);
              if (me) {
                records.push({
                  title: `${c.name} (${c.code})`,
                  grade: me.grade !== undefined ? me.grade : null,
                  feedback: me.feedback
                });
              }
            });
          }
        } catch (e) { }
      }

      let modal = document.getElementById('modal-student-grades-view');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-student-grades-view';
        modal.className = 'modal-dialog-backdrop';
        document.body.appendChild(modal);
      }
      modal.style.display = 'flex';

      const cardsHtml = records.length > 0 ? records.map(r => {
        const hasGrade = r.grade !== null && r.grade !== undefined;
        const passed = hasGrade && Number(r.grade) >= 10;
        const borderCol = !hasGrade ? '#475569' : (passed ? '#22c55e' : '#ef4444');
        const statusText = !hasGrade ? 'Pendiente de Evaluación' : (passed ? 'Aprobado' : 'Por Mejorar / Reprobado');
        const statusCol = !hasGrade ? '#94a3b8' : (passed ? '#4ade80' : '#f87171');

        return `
          <div style="background:#181818;border:1px solid ${borderCol};border-radius:8px;padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong style="font-size:13px;color:#ffffff">${this._esc(r.title)}</strong>
              <span style="font-size:11px;font-weight:700;color:${statusCol};border:1px solid ${borderCol};padding:2px 8px;border-radius:10px">${statusText}</span>
            </div>
            <div style="font-size:26px;font-weight:800;color:${statusCol};margin:6px 0">${hasGrade ? r.grade + ' / 20' : 'Sin calificar'}</div>
            <div style="font-size:11.5px;color:#cbd5e1;background:#121212;border:1px solid #2a2a2a;border-radius:6px;padding:10px;margin-top:8px">
              <strong style="color:#9ca3af;display:block;margin-bottom:3px">Retroalimentación del Docente:</strong>
              ${this._esc(r.feedback || 'El docente aún no ha registrado observaciones.')}
            </div>
          </div>
        `;
      }).join('') : `
        <div style="text-align:center;padding:28px 16px;background:#141414;border:1px dashed #333;border-radius:6px;color:#888;font-size:12px">
          No estás inscrito en ningún aula virtual todavía ni tienes calificaciones asignadas.
        </div>
      `;

      modal.innerHTML = `
        <div class="suite-modal-window" style="max-width:520px">
          <div class="suite-modal-header">
            <h3 class="suite-modal-title">Mis Calificaciones y Feedback</h3>
            <button class="suite-modal-close" id="btn-close-std-grades">×</button>
          </div>
          <div class="suite-modal-body" style="display:flex;flex-direction:column;gap:12px">
            ${cardsHtml}
          </div>
          <div class="suite-modal-footer">
            <button class="hub-btn-open-proj" id="btn-close-std-grades-ft">Aceptar</button>
          </div>
        </div>
      `;

      const close = () => { modal.style.display = 'none'; };
      modal.querySelector('#btn-close-std-grades').onclick = close;
      modal.querySelector('#btn-close-std-grades-ft').onclick = close;
    }

    _esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
  }

  window.ClassroomManager = ClassroomManager;
  window.classroomManager = new ClassroomManager();
})(window);
