import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { tasksApi } from '../../../services/tasks';
import { FaCheckCircle, FaHourglassHalf, FaEdit, FaCheck } from 'react-icons/fa';
import '../styles/TaskList.css';

/**
 * Displays list of tasks with completion status and complete button
 * Only chargés d'affaire can mark tasks complete
 */
const TaskList = ({ tasks, onTaskComplete, chargeDAffaireId }) => {
  const [loading, setLoading] = useState({});

        const handleCompleteTask = async (taskId, taskName) => {
    const result = await Swal.fire({
      title: `Complete "${taskName}"`,
      input: 'textarea',
      inputLabel: 'Completion description',
      inputPlaceholder: 'Describe what was completed, key details, and any blockers resolved...',
      inputAttributes: {
        'aria-label': 'Task completion description'
      },
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#10b981',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Save description & validate',
      cancelButtonText: 'Cancel',
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return 'Please add a completion description.';
        }
        return null;
      }
    });

    if (result.isConfirmed) {
      setLoading(prev => ({ ...prev, [taskId]: true }));
      try {
        await tasksApi.completeTask(taskId, chargeDAffaireId, result.value || '');
        
        Swal.fire({
          title: 'Validated!',
          text: `Task "${taskName}" has been successfully validated.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false
        });

        if (onTaskComplete) {
          onTaskComplete(taskId);
        }
      } catch (err) {
        Swal.fire('Error', err.message || 'Failed to complete task', 'error');
      } finally {
        setLoading(prev => ({ ...prev, [taskId]: false }));
      }
    }
  };

  const handleEditTask = async (taskId, taskName) => {
    const result = await Swal.fire({
      title: 'Edit Task?',
      text: `Do you want to set "${taskName}" back to pending to make changes?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Yes, set to pending',
      cancelButtonText: 'Cancel'
    });

    if (result.isConfirmed) {
      setLoading(prev => ({ ...prev, [taskId]: true }));
      try {
        await tasksApi.uncompleteTask(taskId);
        
        if (onTaskComplete) {
          onTaskComplete(taskId);
        }
      } catch (err) {
        Swal.fire('Error', err.message || 'Failed to reset task', 'error');
      } finally {
        setLoading(prev => ({ ...prev, [taskId]: false }));
      }
    }
  };

  if (!tasks || tasks.length === 0) {
    return <div className="task-list-empty">No tasks yet</div>;
  }

  return (
    <div className="task-list-premium">
      {tasks.map((task) => (
        <div 
          key={task.id} 
          className={`task-card-premium ${task.completed ? 'completed' : 'pending'}`}
        >
          <div className="task-main-info">
            <div className={`task-status-indicator ${task.completed ? 'completed' : 'pending'}`}>
              {task.completed ? <FaCheckCircle /> : <FaHourglassHalf />}
            </div>
            <div className="task-text">
              <h4 className="task-name-text">{task.name}</h4>
              <div className="task-meta-row">
                <span className="task-weight-badge">{Number(task.weightPercent).toFixed(1)}% Weight</span>
                <span className={`task-status-label ${task.completed ? 'completed' : 'pending'}`}>
                  {task.completed ? 'Validated' : 'In Progress'}
                </span>
              </div>
              {task.completed && task.completionDescription && (
                <p className="task-completion-description">
                  {task.completionDescription}
                </p>
              )}
            </div>
          </div>

          <div className="task-actions-premium">
            {chargeDAffaireId && !task.completed && (
              <button
                className="btn-validate-task"
                onClick={() => handleCompleteTask(task.id, task.name)}
                disabled={loading[task.id]}
              >
                {loading[task.id] ? (
                  <div className="spinner-mini"></div>
                ) : (
                  <>
                    <FaCheck />
                    <span>Validate</span>
                  </>
                )}
              </button>
            )}
            
            {chargeDAffaireId && task.completed && (
              <button
                className="btn-reopen-task"
                onClick={() => handleEditTask(task.id, task.name)}
                disabled={loading[task.id]}
                title="Reset to Pending"
              >
                <FaEdit />
                <span>Re-open</span>
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default TaskList;
