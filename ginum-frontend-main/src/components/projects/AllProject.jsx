import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiSearch,
  FiEdit,
  FiTrash2,
  FiRefreshCw,
  FiFolder,
  FiCalendar,
  FiUser,
  FiDollarSign,
  FiHash,
  FiEye,
} from "../../ui/icons/react-icons-fi.js";
import { apiUrl } from "../../utils/api";
import Alert from "../Alert/Alert";
import PageHeader from "../common/PageHeader";
import EditProjectModal from "./EditProjectModal";
import ViewProjectModal from "./ViewProjectModal";
import UiButton from "../../ui/components/Button/Button.jsx";
import UiCard from "../../ui/components/Card/Card.jsx";
import UiTable from "../../ui/components/Table/Table.jsx";


const AllProjects = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedProject, setSelectedProject] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const companyId = sessionStorage.getItem("companyId");
      const token = sessionStorage.getItem("auth_token");

      console.log("Company ID:", companyId);
      console.log("Token:", token);

      if (!companyId || !token) {
        setError("Missing company ID or auth token. Please login again.");
        return;
      }

      const response = await fetch(
        `${apiUrl}/api/companies/${companyId}/projects`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Project fetch error:", errorText);
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();

      console.log("Projects API Response:", data);

      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch projects:", err);
      setError("Failed to fetch projects. " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = projects.filter((project) => {
    const searchLower = searchTerm.toLowerCase();

    return (
      (project.code || "").toLowerCase().includes(searchLower) ||
      (project.name || "").toLowerCase().includes(searchLower) ||
      (project.customerName || "").toLowerCase().includes(searchLower) ||
      (project.priority || "").toLowerCase().includes(searchLower) ||
      (project.workingStatus || "").toLowerCase().includes(searchLower) ||
      (project.startDate || "").toLowerCase().includes(searchLower)
    );
  });

  const formatStatus = (status) => {
    if (!status) return "-";

    return status
      .toString()
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const formatPriority = (priority) => {
    if (!priority) return "-";

    return priority
      .toString()
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const formatAmount = (amount) => {
    const value = Number(amount || 0);

    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-700";
      case "WORKING":
        return "bg-blue-100 text-blue-700";
      case "ACTIVE":
        return "bg-purple-100 text-purple-700";
      case "CANCELLED":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "HIGH":
        return "bg-red-100 text-red-700";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-700";
      case "LOW":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleView = (project) => {
    setSelectedProject(project);
    setIsViewModalOpen(true);
  };

  const handleEdit = (project) => {
    setSelectedProject(project);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = (updatedProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
    );
  };

  const handleDelete = async (project) => {
    const result = await Alert.confirm(
      "Are you sure you want to permanently delete this project record?",
      "Delete",
      "Cancel"
    );
    if (result.isConfirmed) {
      try {
        const companyId = sessionStorage.getItem("companyId");
        const token = sessionStorage.getItem("auth_token");

        const response = await fetch(
          `${apiUrl}/api/companies/${companyId}/projects/${project.id}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || "Failed to delete project.");
        }

        Alert.success("Project deleted successfully!");
        setProjects((prev) => prev.filter((p) => p.id !== project.id));
      } catch (err) {
        console.error("Error deleting project:", err);
        Alert.error(err.message || "Failed to delete project.");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mx-4 mt-6">
        <p className="font-bold">Error</p>
        <p>{error}</p>

        <button
          type="button"
          onClick={fetchProjects}
          className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2 transition-colors"
        >
          <FiRefreshCw /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 flex flex-col gap-6">
      <PageHeader
        title="Projects"
        subtitle="Manage and track all company projects"
        icon={FiFolder}
        actions={
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="text-gray-400" />
              </div>

              <input
                type="text"
                placeholder="Search projects..."
                className="pl-10 pr-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <UiButton
              type="button"
              onClick={() => navigate("/projects/new")}
              className="gl-btn gl-btn-primary"
            >
              <FiPlus className="mr-1.5" /> Add Project
            </UiButton>
          </div>
        }
      />

      {filteredProjects.length === 0 ? (
        <UiCard className="gl-card p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="h-16 w-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500 mb-4 shadow-sm border border-indigo-100/50 mx-auto">
            <FiFolder size={30} />
          </div>

          <p className="text-gray-600 text-lg">
            {projects.length === 0
              ? "No projects found."
              : "No matching projects found."}
          </p>

          <button
            type="button"
            onClick={() => navigate("/projects/new")}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <FiPlus /> Add New Project
          </button>
        </UiCard>
      ) : (
        <div className="gl-table-container">
          <div className="overflow-x-auto">
            <UiTable className="gl-table">
              <thead>
                <tr>
                  <th>
                    Project
                  </th>

                  <th>
                    Customer
                  </th>

                  <th>
                    Start Date
                  </th>

                  <th>
                    Priority
                  </th>

                  <th>
                    Status
                  </th>

                  <th className="text-right">
                    Total Cost
                  </th>

                  <th className="text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredProjects.map((project) => (
                  <tr
                    key={project.id}
                    
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                          <FiFolder size={20} />
                        </div>

                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {project.name || "-"}
                          </div>

                          <div className="text-sm text-gray-500 flex items-center">
                            <FiHash className="mr-1" size={14} />
                            {project.code || "-"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        <FiUser className="mr-2" size={14} />
                        {project.customerName || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 flex items-center">
                        <FiCalendar className="mr-2" size={14} />
                        {project.startDate || "-"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityClass(
                          project.priority
                        )}`}
                      >
                        {formatPriority(project.priority)}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusClass(
                          project.workingStatus
                        )}`}
                      >
                        {formatStatus(project.workingStatus)}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm font-semibold text-gray-900 flex items-center justify-end">
                        <FiDollarSign className="mr-1" size={14} />
                        {formatAmount(project.totalCost)}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => handleView(project)}
                          className="text-gray-600 hover:text-gray-900 p-1 rounded-full hover:bg-gray-50 transition-colors"
                          title="View"
                        >
                          <FiEye size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEdit(project)}
                          className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-blue-50 transition-colors"
                          title="Edit"
                        >
                          <FiEdit size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(project)}
                          className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-50 transition-colors"
                          title="Delete"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </UiTable>
          </div>

          <div className="bg-gray-50 px-6 py-3 text-sm text-gray-600">
            Showing {filteredProjects.length} of {projects.length} projects
          </div>
        </div>
      )}

      {isViewModalOpen && selectedProject && (
        <ViewProjectModal
          project={selectedProject}
          onClose={() => {
            setIsViewModalOpen(false);
            setSelectedProject(null);
          }}
        />
      )}

      {isEditModalOpen && selectedProject && (
        <EditProjectModal
          project={selectedProject}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedProject(null);
          }}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
};

export default AllProjects;