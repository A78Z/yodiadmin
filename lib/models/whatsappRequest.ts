// Demandes de commande WhatsApp, créées par la boutique (même modèle que son lib/models/whatsappRequest.ts).
// Collection séparée de `orders` : une demande n'est une vente qu'une fois livrée et payée.
import mongoose, { Schema } from "mongoose";

const whatsappRequestSchema = new Schema(
  {
    _id: { type: String, required: true }, // UUID créé par la boutique, pas un ObjectId
    status: { type: String, required: true },
    products: [{
      _id: false,
      productId: { type: String, required: true },
      title: { type: String, required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      unitPrice: { type: Number, required: true },
      lineTotal: { type: Number, required: true },
    }],
    productsTotal: { type: Number, required: true },
    shippingCost: { type: Number, default: null }, // null = à confirmer avec le client
    paidAt: { type: Date }, // écrit par l'admin quand la commande passe à « Livrée et payée »
    currency: { type: String }, // devise affichée au client ; tous les montants sont en FCFA
    phone: { type: String, required: true },
    address: { type: String, required: true },
    deliveryCountry: { type: String },
    customerName: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  // L'admin ne crée jamais la collection : elle naît avec la première demande de la boutique.
  { timestamps: true, collection: "whatsapp_requests", autoIndex: false, autoCreate: false }
);

const WhatsAppRequestModel =
  mongoose.models.whatsappRequest || mongoose.model("whatsappRequest", whatsappRequestSchema);
export default WhatsAppRequestModel;
