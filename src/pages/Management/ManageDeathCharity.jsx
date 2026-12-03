// @ts-nocheck
import { useIsNarrow } from "@/hooks/useIsNarrow";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import MobileManageDeathCharity from "@/pages/Mobile/ManageDeathCharity";
import { translate } from "@/utils/translations";
import {
  MapPin,
  Plus,
  Edit,
  Trash2,
  Save,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import SearchBar from "@/components/forms/SearchBar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Breadcrumb from "@/components/Breadcrumb";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import { useCrudPermissions } from "@/components/PermissionsContext";
import { STATES_MY } from "@/utils/enums";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import AccessDeniedComponent from "@/components/AccessDeniedComponent";
import { useAdminAccess } from "@/utils/auth";
import InlineLoadingComponent from "@/components/InlineLoadingComponent";
import NoDataTableComponent from "@/components/NoDataTableComponent";
import {
  useGetDeathCharityPaginated,
  useDeathCharityMutations,
  fetchAllDeathCharities,
} from "@/mutations/useDeathCharityMutations";
import TableExportButtons from "@/components/TableExportButtons";
import { defaultDeathCharityField } from "@/utils/defaultformfields";
import TextInputForm from "@/components/forms/TextInputForm.jsx";
import SelectForm from "@/components/forms/SelectForm";
import CheckboxForm from "@/components/forms/CheckboxForm";
import { useGetOrganisationPaginated } from "@/mutations/useOrganisationMutations";
import { Switch } from "@/components/ui/switch";
import { useGetMosquesByOrganisationId } from "@/mutations/useMosqueMutations";

export default function ManageDeathCharity() {
  const isNarrow = useIsNarrow();
  if (isNarrow) return <MobileManageDeathCharity />;
  return <ManageDeathCharityDesktop />;
}

const deathCharityExportColumns = [
  {
    key: "name",
    label: translate("Death Charity"),
    value: (d) => d.name || "-",
  },
  {
    key: "state",
    label: translate("State"),
    value: (d) => d.state || "-",
  },
  {
    key: "contactperson",
    label: translate("Contact Person"),
    value: (d) => d.contactperson || "-",
  },
  {
    key: "organisation",
    label: translate("Organisation"),
    value: (d) => d.organisation?.name || "-",
  },
  {
    key: "isactive",
    label: translate("Status"),
    value: (d) => (d.isactive ? translate("Active") : translate("Inactive")),
  },
];

function ManageDeathCharityDesktop() {
  const {
    currentUser,
    loadingUser,
    hasAdminAccess,
    isSuperAdmin,
    currentUserStates,
  } = useAdminAccess();

  const [searchParams, setSearchParams] = useSearchParams();
  const urlPage = parseInt(searchParams.get("page") || "1");
  const urlName = searchParams.get("name") || "";
  const urlState = searchParams.get("state") || "";
  const urlSortField = searchParams.get("sortField") || "";
  const urlSortOrder = searchParams.get("sortOrder") || "";

  const [tempName, setTempName] = useState(urlName);
  const [tempState, setTempState] = useState(urlState);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDeathCharity, setEditingDeathCharity] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deathCharityToDelete, setDeathCharityToDelete] = useState(null);

  const {
    loading: permissionsLoading,
    canView,
    canCreate,
    canEdit,
    canDelete,
  } = useCrudPermissions("death_charity");

  const { deathCharityList, totalPages, isLoading } =
    useGetDeathCharityPaginated({
      page: urlPage,
      pageSize: itemsPerPage,
      filterName: urlName,
      filterState: urlState || undefined,
      sortField: urlSortField || undefined,
      sortOrder:
        urlSortOrder === "ASC" || urlSortOrder === "DESC"
          ? urlSortOrder
          : undefined,
    });

  // every row matching the applied (URL) filters, not just this page
  const fetchDeathCharitiesForExport = () =>
    fetchAllDeathCharities({
      filterName: urlName,
      filterState: urlState || undefined,
      sortField: urlSortField || undefined,
      sortOrder: urlSortOrder,
      organisationId: currentUser?.organisation?.id ?? null,
      isSuperAdmin,
    });

  const { createDeathCharity, updateDeathCharity, deleteDeathCharity } =
    useDeathCharityMutations();

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: defaultDeathCharityField,
  });

  const isactive = watch("isactive");
  const organisationId = watch("organisation");

  const { organisationsList } = useGetOrganisationPaginated({});

  const { data: mosqueList = [] } = useGetMosquesByOrganisationId(
    organisationId ? Number(organisationId) : null,
  );

  useEffect(() => {
    setTempName(urlName);
    setTempState(urlState);
  }, [urlName, urlState]);

  const handleSearch = () => {
    const params = { page: "1", name: "", state: "" };
    if (tempName) params.name = tempName;
    if (tempState) params.state = tempState;
    setSearchParams(params);
  };

  const handleReset = () => setSearchParams({});

  const handleSort = (field) => {
    const newOrder =
      urlSortField === field && urlSortOrder === "ASC" ? "DESC" : "ASC";
    setSearchParams({
      ...Object.fromEntries(searchParams),
      page: "1",
      sortField: field,
      sortOrder: newOrder,
    });
  };

  const SortIcon = ({ field }) => {
    if (urlSortField !== field)
      return <ChevronsUpDown className="w-3 h-3 ml-1 text-gray-400" />;
    return urlSortOrder === "ASC" ? (
      <ChevronUp className="w-3 h-3 ml-1 text-emerald-500" />
    ) : (
      <ChevronDown className="w-3 h-3 ml-1 text-emerald-500" />
    );
  };

  const openAddDialog = () => {
    setEditingDeathCharity(null);
    reset(defaultDeathCharityField);
    setIsDialogOpen(true);
  };

  const openEditDialog = (deathCharity) => {
    setEditingDeathCharity({ ...deathCharity });
    reset({
      ...deathCharity,
      organisation: deathCharity.organisation?.id?.toString() ?? "",
      isselfregister: deathCharity.isselfregister ?? true,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = async (formData) => {
    const submitData = {
      ...formData,
      mosqueid: Number(formData.mosqueid) || null,
      registrationfee: Number(formData.registrationfee) || 0,
      yearlyfee: Number(formData.yearlyfee) || 0,
      deathbenefitamount: Number(formData.deathbenefitamount) || 0,
      maxdependents: Number(formData.maxdependents) || 0,
      organisation: formData.organisation
        ? { id: Number(formData.organisation) }
        : null,
    };

    try {
      if (editingDeathCharity) {
        await updateDeathCharity.mutateAsync({
          id: editingDeathCharity.id,
          data: submitData,
        });
      } else {
        await createDeathCharity.mutateAsync(submitData);
      }
      setIsDialogOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const confirmDelete = async () => {
    if (!deathCharityToDelete) return;

    try {
      await deleteDeathCharity.mutateAsync(deathCharityToDelete.id);
      setDeleteDialogOpen(false);
      setDeathCharityToDelete(null);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  if (loadingUser || permissionsLoading) {
    return <PageLoadingComponent />;
  }

  if (!hasAdminAccess) {
    return <AccessDeniedComponent />;
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: translate("Admin Dashboard"), page: "AdminDashboard" },
            {
              label: translate("Manage Death Charity"),
              page: "ManageDeathCharity",
            },
          ]}
        />
        <AccessDeniedComponent />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: translate("Admin Dashboard"), page: "AdminDashboard" },
          {
            label: translate("Manage Death Charity"),
            page: "ManageDeathCharity",
          },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MapPin className="w-6 h-6 text-emerald-600" />
          {translate("Manage Death Charity")}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <TableExportButtons
            fetchRows={fetchDeathCharitiesForExport}
            columns={deathCharityExportColumns}
            filename="death-charities"
            pdfTitle={translate("Manage Death Charity")}
            pdfSubtitle={
              currentUser?.organisation?.name
                ? `${translate("Organisation")}: ${currentUser.organisation.name}`
                : undefined
            }
          />
          {canCreate && (
            <Button
              onClick={openAddDialog}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              {translate("Add Death Charity")}
            </Button>
          )}
        </div>
      </div>

      <SearchBar
        onSearch={handleSearch}
        onReset={handleReset}
        filters={[
          {
            type: "text",
            key: "name",
            value: tempName,
            onChange: setTempName,
            label: translate("Death Charity"),
          },
          {
            type: "select",
            key: "state",
            show: isSuperAdmin,
            value: tempState,
            onChange: setTempState,
            label: "Negeri",
            options: STATES_MY.map((state) => ({ value: state, label: state })),
          },
        ]}
      />

      <Card className="border-0 shadow-md dark:bg-slate-800">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead
                  className="cursor-pointer select-none"
                  onClick={() => handleSort("name")}
                >
                  <span className="flex items-center">
                    {translate("Death Charity")}
                    <SortIcon field="name" />
                  </span>
                </TableHead>
                <TableHead
                  className="text-center cursor-pointer select-none"
                  onClick={() => handleSort("state")}
                >
                  <span className="flex items-center justify-center">
                    {translate("State")}
                    <SortIcon field="state" />
                  </span>
                </TableHead>
                <TableHead className="text-center">
                  {translate("Contact Person")}
                </TableHead>
                <TableHead className="text-center">
                  {translate("Organisation")}
                </TableHead>
                <TableHead className="text-center">
                  {translate("Active")}
                </TableHead>
                <TableHead className="text-center">
                  {translate("Actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <InlineLoadingComponent isTable colSpan={6} />
              ) : deathCharityList.items.length === 0 ? (
                <NoDataTableComponent colSpan={6} />
              ) : (
                deathCharityList.items.map((deathCharity) => (
                  <TableRow key={deathCharity.id}>
                    <TableCell className="font-medium">
                      {deathCharity.name}
                    </TableCell>
                    <TableCell className="text-center">
                      {deathCharity.state}
                    </TableCell>
                    <TableCell className="text-center">
                      {deathCharity.contactperson}
                    </TableCell>
                    <TableCell className="text-center">
                      {deathCharity.organisation?.name ?? ""}
                    </TableCell>
                    <TableCell className="text-center">
                      {deathCharity.isactive
                        ? translate("Yes")
                        : translate("No")}
                    </TableCell>
                    <TableCell className="text-center">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(deathCharity)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDeathCharityToDelete(deathCharity);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 0 && (
          <Pagination
            currentPage={urlPage}
            totalPages={totalPages}
            onPageChange={(p) =>
              setSearchParams({
                ...Object.fromEntries(searchParams),
                page: p.toString(),
              })
            }
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={(v) => {
              setItemsPerPage(v);
              setSearchParams({
                ...Object.fromEntries(searchParams),
                page: "1",
              });
            }}
            totalItems={deathCharityList.total}
          />
        )}
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[80vw] max-h-[90vh] overflow-y-auto dark:bg-slate-800">
          <DialogHeader>
            <DialogTitle>
              {editingDeathCharity
                ? translate("Edit Death Charity")
                : translate("Add Death Charity")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Organisation Details")}
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    <SelectForm
                      name="organisation"
                      control={control}
                      label={translate("Managing Organisation")}
                      placeholder={translate("All managing organisations")}
                      options={organisationsList.items.map((org) => ({
                        value: org.id,
                        label: org.name,
                      }))}
                      required
                      errors={errors}
                    />
                    <div className="grid grid-cols-1 gap-4">
                      <SelectForm
                        name="mosqueid"
                        control={control}
                        label={translate("Managing Mosque")}
                        placeholder={translate("Select managing mosque")}
                        options={mosqueList.map((mosque) => ({
                          value: mosque.id,
                          label: mosque.name,
                        }))}
                        required
                        errors={errors}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Basic Information")}
                  </h3>
                  <TextInputForm
                    name="name"
                    control={control}
                    label={translate("Name")}
                    required
                    errors={errors}
                  />
                  <SelectForm
                    name="state"
                    control={control}
                    label={translate("State")}
                    placeholder={translate("Select states")}
                    options={isSuperAdmin ? STATES_MY : currentUserStates || []}
                    required
                    errors={errors}
                  />
                  <TextInputForm
                    name="description"
                    control={control}
                    label={translate("Description")}
                    isTextArea
                  />
                </div>
              </div>

              <div className="space-y-6 border-l pl-6 dark:border-slate-600">
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Contact Information")}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <TextInputForm
                      name="contactperson"
                      control={control}
                      label={translate("Contact Person")}
                      required
                      errors={errors}
                    />
                    <TextInputForm
                      name="contactphone"
                      control={control}
                      label={translate("Contact Phone No.")}
                      required
                      errors={errors}
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Fee Information")}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <TextInputForm
                      name="registrationfee"
                      control={control}
                      label={translate("Registration Fee")}
                      isMoney
                      required
                      errors={errors}
                    />
                    <TextInputForm
                      name="yearlyfee"
                      control={control}
                      label={translate("Yearly Fee")}
                      isMoney
                      required
                      errors={errors}
                    />
                  </div>
                  <TextInputForm
                    name="deathbenefitamount"
                    control={control}
                    label={translate("Death Benefit Amount")}
                    isMoney
                    required
                    errors={errors}
                  />
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Coverage Details")}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <CheckboxForm
                      name="coversspouse"
                      control={control}
                      label={translate("Covers Spouse")}
                    />
                    <CheckboxForm
                      name="coverschildren"
                      control={control}
                      label={translate("Covers Children")}
                    />
                  </div>
                  <TextInputForm
                    name="maxdependents"
                    control={control}
                    label={translate("Max Dependents")}
                    isNumber
                    required
                    errors={errors}
                  />
                  <CheckboxForm
                    name="isselfregister"
                    control={control}
                    label={translate("Allow Self Register")}
                  />
                </div>
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
                    {translate("Status")}
                  </h3>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={isactive}
                      onCheckedChange={(v) => setValue("isactive", v)}
                    />
                    <Label>{translate("Active")}</Label>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                {translate("Close")}
              </Button>
              <Button
                type="submit"
                disabled={
                  createDeathCharity.isPending ||
                  updateDeathCharity.isPending ||
                  isSubmitting
                }
              >
                <Save className="w-4 h-4 mr-2" />
                {translate("Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title={translate("Delete Death Charity")}
        description={`${translate("Delete")} "${deathCharityToDelete?.name ?? ""}"?`}
        onConfirm={confirmDelete}
        confirmText={translate("Delete")}
        variant="destructive"
      />
    </div>
  );
}
