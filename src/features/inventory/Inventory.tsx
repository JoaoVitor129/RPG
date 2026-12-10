import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Backpack, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  matches,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import { makeId, type Campaign } from "../../domain/campaign";
import { itemCategories, itemSchema, type Item } from "../../domain/sheets";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import {
  CampaignRequired,
  DataRows,
  DeleteDialog,
  EditButton,
  Fields,
  ModuleHeading,
  NoRecords,
  Portrait,
  SearchField,
} from "../sheets/shared";
import { putById } from "../sheets/changes";

export function Inventory() {
  const campaign = useCampaign();
  return campaign ? (
    <InventoryList key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Inventário" label="Registros" icon={Backpack} />
      <CampaignRequired />
    </div>
  );
}
function InventoryList({ campaign }: { campaign: Campaign }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [editor, setEditor] = useState<{ item: Item; existing: boolean }>();
  const [deleting, setDeleting] = useState<Item>();
  const update = useWorkspace((state) => state.update);
  const requested = params.get("agent");
  const owner =
    requested === "group" ||
    campaign.agents.some((agent) => agent.id === requested)
      ? requested
      : null;
  const rows = campaign.items.filter(
    (item) =>
      matches(search, item.name, item.description) &&
      (category === "all" || item.category === category) &&
      (owner === null ||
        (owner === "group" ? item.ownerId === null : item.ownerId === owner)),
  );
  const quantityChange = (id: string, delta: number) =>
    safe(
      update(campaign.id, (current) => ({
        items: current.items.map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: Math.max(0, item.quantity + delta),
                equipped: item.equipped && item.quantity + delta > 0,
              }
            : item,
        ),
      })),
    );

  return (
    <div className="page-stack">
      <ModuleHeading
        title="Inventário"
        label="Registros"
        icon={Backpack}
        action="Novo item"
        add={() =>
          setEditor({
            existing: false,
            item: itemSchema.parse({
              id: makeId(),
              name: "Novo item",
              category: "Equipamento",
              description: "",
              quantity: 1,
              ownerId: owner === "group" ? null : owner,
            }),
          })
        }
      />
      <div className="filter-bar">
        <SearchField label="Buscar itens" value={search} change={setSearch} />
        <TextSelect
          label="Categoria"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">Todas</option>
          {itemCategories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </TextSelect>
        <TextSelect
          label="Portador"
          value={owner ?? "all"}
          onChange={(event) =>
            setParams(
              event.target.value === "all" ? {} : { agent: event.target.value },
            )
          }
        >
          <option value="all">Todos</option>
          <option value="group">Estoque do grupo</option>
          {campaign.agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </TextSelect>
      </div>
      <div className="sheet-list">
        {rows.map((item) => (
          <article key={item.id} className="panel panel-section sheet-card">
            <header className="sheet-header">
              <Portrait
                image={item.image}
                name={item.name}
                fallback={Backpack}
              />
              <div className="sheet-heading">
                <p className="eyebrow">
                  {item.category}
                  {item.equipped && " · Equipado"}
                </p>
                <h2>{item.name}</h2>
              </div>
              <div className="actions">
                <EditButton
                  name={item.name}
                  onClick={() => setEditor({ item, existing: true })}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  title="Excluir"
                  aria-label={"Excluir " + item.name}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            </header>
            <div className="quantity-row">
              <strong>Quantidade: {item.quantity}</strong>
              <Button
                size="icon"
                disabled={item.quantity === 0}
                aria-label={"Diminuir quantidade de " + item.name}
                onClick={() => quantityChange(item.id, -1)}
              >
                <Minus size={15} />
              </Button>
              <Button
                size="icon"
                aria-label={"Aumentar quantidade de " + item.name}
                onClick={() => quantityChange(item.id, 1)}
              >
                <Plus size={15} />
              </Button>
            </div>
            <DataRows
              rows={[
                [
                  "Portador",
                  campaign.agents.find((agent) => agent.id === item.ownerId)
                    ?.name ?? "Estoque do grupo",
                ],
                ["Espaços por unidade", item.spaces],
                ["Descrição", item.description],
                ["Anotações", item.notes],
              ]}
            />
          </article>
        ))}
      </div>
      {!rows.length && <NoRecords text="Nenhum item encontrado." />}
      {editor && (
        <Dialog
          title={editor.existing ? "Editar " + editor.item.name : "Novo item"}
          close={() => setEditor(undefined)}
        >
          <ItemEditor
            item={editor.item}
            campaign={campaign}
            close={() => setEditor(undefined)}
            save={(item) =>
              update(
                campaign.id,
                (current) => {
                  if (
                    item.ownerId &&
                    !current.agents.some((agent) => agent.id === item.ownerId)
                  )
                    throw new Error("O portador já foi removido.");
                  return {
                    items: putById(current.items, item, editor.existing),
                  };
                },
                "Item salvo.",
              )
            }
          />
        </Dialog>
      )}
      {deleting && (
        <DeleteDialog
          name={deleting.name}
          close={() => setDeleting(undefined)}
          remove={() =>
            update(
              campaign.id,
              (current) => ({
                items: current.items.filter((item) => item.id !== deleting.id),
              }),
              "Item excluído.",
            )
          }
        />
      )}
    </div>
  );
}
function ItemEditor({
  item,
  campaign,
  close,
  save,
}: {
  item: Item;
  campaign: Campaign;
  close: () => void;
  save: (item: Item) => Promise<void>;
}) {
  return (
    <EditForm
      image={{ value: item.image }}
      close={close}
      submitLabel="Salvar item"
      save={async (data, image) => {
        const quantity = numberField(data, "quantity");
        const ownerId = field(data, "owner") || null;
        await save(
          itemSchema.parse({
            ...item,
            name: field(data, "name"),
            category: field(data, "category"),
            description: field(data, "description"),
            image,
            quantity,
            spaces: numberField(data, "spaces"),
            ownerId,
            equipped: data.has("equipped") && Boolean(ownerId && quantity),
            notes: field(data, "notes"),
          }),
        );
      }}
    >
      <TextField
        label="Nome"
        name="name"
        defaultValue={item.name}
        required
        maxLength={120}
        autoFocus
      />
      <div className="form-grid">
        <TextSelect
          label="Categoria"
          name="category"
          defaultValue={item.category}
        >
          {itemCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </TextSelect>
        <TextSelect
          label="Portador"
          name="owner"
          defaultValue={item.ownerId ?? ""}
        >
          <option value="">Estoque do grupo</option>
          {campaign.agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </TextSelect>
        <TextField
          label="Quantidade"
          name="quantity"
          type="number"
          min={0}
          required
          defaultValue={item.quantity}
        />
        <TextField
          label="Espaços por unidade"
          name="spaces"
          type="number"
          min={0}
          step="any"
          defaultValue={item.spaces ?? undefined}
        />
      </div>
      <Check
        label="Equipado pelo portador"
        name="equipped"
        defaultChecked={item.equipped}
      />
      <TextArea
        label="Descrição"
        name="description"
        defaultValue={item.description}
      />
      <Fields title="Anotações">
        <TextArea label="Anotações" name="notes" defaultValue={item.notes} />
      </Fields>
    </EditForm>
  );
}
