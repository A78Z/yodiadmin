"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { columns } from "./columns";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OrdersTable } from "@/components/orders-table";
import { ORDER_STATUS } from "@/lib/constants";
import { Order } from "./columns";
import {
  PackageCheck,
  Clock3,
  LoaderCircle,
  PackageX,
  ShoppingCart,
} from "lucide-react";
import { OrderDetailsDialog } from "@/components/order-details-dialog";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { CurrencyEditDialog } from "@/components/currency-edit-dialog";
import { Button } from "@/components/ui/button";
import { Coins } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppSales } from "@/components/whatsapp-sales";

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCurrencyDialogOpen, setIsCurrencyDialogOpen] = useState(false);
  const [currency, setCurrency] = useState<{
    name: string;
    rate: number;
  } | null>(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  // console.log(orders);
  const fetchOrders = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        search: searchTerm,
        status: statusFilter,
      });

      const response = await fetch(`/api/orders?${params}`);
      if (!response.ok)
        throw new Error("Erreur lors de la récupération des commandes");
      const data = await response.json();

      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Erreur:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [searchTerm, statusFilter]);

  const fetchCurrency = async () => {
    try {
      const response = await fetch("/api/currency");
      if (response.ok) {
        const data = await response.json();
        setCurrency(data);
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de la devise:", error);
    }
  };

  useEffect(() => {
    fetchCurrency();
  }, []);

  useEffect(() => {
    const handleViewOrder = (event: CustomEvent<Order>) => {
      setSelectedOrder(event.detail);
      setIsDetailsOpen(true);
    };

    const handleOrderStatusUpdated = (event: CustomEvent<Order>) => {
      const updatedOrder = event.detail;
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order._id === updatedOrder._id ? updatedOrder : order
        )
      );
    };

    window.addEventListener("viewOrder", handleViewOrder as EventListener);
    window.addEventListener(
      "orderStatusUpdated",
      handleOrderStatusUpdated as EventListener
    );

    return () => {
      window.removeEventListener("viewOrder", handleViewOrder as EventListener);
      window.removeEventListener(
        "orderStatusUpdated",
        handleOrderStatusUpdated as EventListener
      );
    };
  }, []);

  const stats = {
    total: orders.length,
    delivered: orders.filter((order) => order.status === "delivered").length,
    pending: orders.filter((order) => order.status === "pending").length,
    processing: orders.filter((order) => order.status === "processing").length,
    cancelled: orders.filter((order) => order.status === "cancelled").length,
    totalAmount: orders.reduce((sum, order) => sum + order.total, 0),
  };

  const statCards = [
    {
      title: "Total Commandes",
      value: stats.total,
      icon: ShoppingCart,
      color: "bg-blue-500",
    },
    {
      title: "Commandes Livrées",
      value: stats.delivered,
      icon: PackageCheck,
      color: "bg-green-500",
    },
    {
      title: "En Attente",
      value: stats.pending,
      icon: Clock3,
      color: "bg-yellow-500",
    },
    {
      title: "En Traitement",
      value: stats.processing,
      icon: LoaderCircle,
      color: "bg-purple-500",
    },
    {
      title: "Annulées",
      value: stats.cancelled,
      icon: PackageX,
      color: "bg-red-500",
    },
    {
      title: "Montant Total",
      value:
        Number(
          stats.totalAmount * Number(orders[0]?.valueCurrency || 1)
        ).toFixed(2) +
        " " +
        (orders[0]?.selectedCurrency || "FCFA"),
      icon: ShoppingCart,
      color: "bg-indigo-500",
    },
  ];

  const renderStatCard = (stat: (typeof statCards)[0], index: number) => {
    const Icon = stat.icon;
    return (
      <Card key={index} className="admin-stat">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
          <div className="admin-stat-icon">
            <Icon className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="admin-stat-value">{stat.value}</div>
        </CardContent>
      </Card>
    );
  };

  const deleteOrder = async (id: string) => {
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: "DELETE",
      });
      if (!response.ok)
        throw new Error("Erreur lors de la suppression de la commande");
      await response.json();
      toast.success("Commande supprimée avec succès", {
        style: {
          color: "#10B981",
        },
        position: "top-right",
      });
      fetchOrders();
    } catch (error) {
      console.error("Erreur:", error);
      toast.error("Erreur lors de la suppression de la commande", {
        style: {
          color: "#EF4444",
        },
        position: "top-right",
      });
    }
  };

  return (
    <>
      <div className="admin-page">
        <div className="admin-intro">
          <div><p className="admin-eyebrow">Maison Yodi-K · Votre activité</p><h1>Le quotidien de la maison.</h1><p className="admin-subtitle">Commandes, livraisons et suivi de votre boutique, au même endroit.</p></div>
          <Button
            onClick={() => setIsCurrencyDialogOpen(true)}
            className="admin-currency"
          >
            <Coins className="h-4 w-4 mr-2" />
            <span className="mr-2">Modifier la devise</span>
            {currency && (
              <span className="admin-currency-rate">
                {currency.name} (${currency.rate})
              </span>
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Indicateurs des commandes affichées sur cette page</p>
        <div className="admin-stats">
          {statCards.map(renderStatCard)}
        </div>
        <WhatsAppSales />

        <div>
          <ChartAreaInteractive />
        </div>

        <Card>
          <CardHeader>
            <div className="admin-section-heading">
              <CardTitle>Commandes récentes</CardTitle>
              <div className="admin-filters">
                <Input
                  aria-label="Rechercher une commande" placeholder="Nom, numéro de commande…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="max-w-sm"
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filtrer par statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    {Object.entries(ORDER_STATUS).map(([status, info]) => (
                      <SelectItem key={status} value={status}>
                        {info.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-[400px] w-full" />
              </div>
            ) : (
              <OrdersTable
                columns={columns}
                data={orders as unknown as Order[]}
                pagination={pagination}
                onPageChange={(page) => fetchOrders(page)}
                onDeleteOrder={(id) => deleteOrder(id)}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <OrderDetailsDialog
        order={selectedOrder as Order | null}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
      />

      <CurrencyEditDialog
        open={isCurrencyDialogOpen}
        onOpenChange={setIsCurrencyDialogOpen}
        onUpdate={fetchCurrency}
      />
    </>
  );
}
