package org.eventapp.eventspr.service;

import org.eventapp.eventspr.model.PackageOffer;
import org.eventapp.eventspr.model.PackageServiceItem;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.Set;

@Service
public class PackageService {

    /**
     * Calcule la remise globale d'un package.
     * Règle : 1% de base par élément, max 10% (si 10+ éléments).
     * Si un élément est supprimé du package proposé par l'IA (supposons 10 éléments initialement),
     * la réduction diminue (ex: 7 éléments -> 7%).
     * La réduction est calculée depuis le prix le plus bas du package.
     */
    public BigDecimal calculateDiscount(PackageOffer packageOffer) {
        Set<PackageServiceItem> items = packageOffer.getItems();
        int elementCount = items.size();
        if (elementCount == 0) return BigDecimal.ZERO;

        // Réduction de 1% par élément, max 10%
        BigDecimal discountRate = BigDecimal.valueOf(Math.min(elementCount, 10))
                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        
        // Trouver le prix le plus bas parmi les items du package
        BigDecimal minPrice = items.stream()
                .map(PackageServiceItem::getPrice)
                .min(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);

        // La réduction est calculée depuis le prix le plus bas
        return minPrice.multiply(discountRate).setScale(2, RoundingMode.HALF_UP);
    }

    public void applyDiscount(PackageOffer packageOffer) {
        BigDecimal totalBeforeDiscount = packageOffer.getItems().stream()
                .map(PackageServiceItem::getPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        BigDecimal discountAmount = calculateDiscount(packageOffer);
        BigDecimal finalPrice = totalBeforeDiscount.subtract(discountAmount);
        
        packageOffer.setTotalPrice(totalBeforeDiscount);
        packageOffer.setDiscountPercent(BigDecimal.valueOf(Math.min(packageOffer.getItems().size(), 10)));
        packageOffer.setFinalPrice(finalPrice);
    }
}
