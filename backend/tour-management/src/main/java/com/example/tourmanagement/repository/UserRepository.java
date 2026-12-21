
package com.example.tourmanagement.repository;

import com.example.tourmanagement.entity.User;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
    List<User> findByCompany_Id(Long companyId);
    @Modifying
    @Transactional
    @Query("update User u set u.lastSeen = :now where u.email = :email")
    int touchSeen(@Param("email") String email,
                  @Param("now") LocalDateTime now);

    @Modifying
    @Transactional
    @Query("""
       update User u set u.lastSeen = :now, u.lastActivity = :now
       where u.email = :email
         and (u.lastActivity is null or u.lastActivity < :threshold)
       """)
    int touchActivity(@Param("email") String email,
                      @Param("now") LocalDateTime now,
                      @Param("threshold") LocalDateTime threshold);
}
